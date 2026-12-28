//! Static guards for the Tauri boundary and IPC dispatch surface.

use std::{
    collections::{BTreeMap, BTreeSet},
    fs,
    path::PathBuf,
};

use syn::{
    parse::Parser,
    punctuated::Punctuated,
    visit::{self, Visit},
    Expr, ExprCall, ExprMacro, Item, ItemFn, Path, Token, TypePath, UseTree,
};

const COMMAND_GATE_EXCEPTIONS: &[(&str, &str)] = &[
    (
        "acknowledge_shutdown",
        "must answer while every write slot is held by a long clone or push; it only sets a flag",
    ),
    (
        "cancel_transfer",
        "must set a cancellation flag without waiting behind active transfer permits",
    ),
    (
        "open_external_url",
        "only validates a user-selected URL before delegating to the operating system browser",
    ),
];

const LIVE_GITHUB_COMMANDS: &[&str] = &[
    "list_github_repositories",
    "clone_github_repository",
    "github_repository_owners",
    "create_github_repository",
];

fn command_sources() -> Vec<PathBuf> {
    let directory = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("src/commands");
    let mut paths = fs::read_dir(directory)
        .expect("command source directory must be readable")
        .map(|entry| entry.expect("command source entry must be readable").path())
        .filter(|path| path.extension().is_some_and(|extension| extension == "rs"))
        .collect::<Vec<_>>();
    paths.sort();
    paths
}

fn command_functions() -> (BTreeMap<String, ItemFn>, BTreeMap<String, BTreeSet<String>>) {
    let mut commands = BTreeMap::new();
    let mut gates_by_command = BTreeMap::new();
    for path in command_sources() {
        let source = fs::read_to_string(&path).expect("command source must be readable");
        let file = syn::parse_file(&source).expect("command source must parse as Rust");
        let gates = source_runtime_gates(&file);
        for item in file.items {
            let Item::Fn(function) = item else {
                continue;
            };
            let is_command = function.attrs.iter().any(|attribute| {
                let segments = &attribute.path().segments;
                segments.len() == 2
                    && segments[0].ident == "tauri"
                    && segments[1].ident == "command"
            });
            if is_command {
                let name = function.sig.ident.to_string();
                assert!(commands.insert(name.clone(), function).is_none());
                gates_by_command.insert(name, gates.clone());
            }
        }
    }
    (commands, gates_by_command)
}

#[derive(Default)]
struct GateCalls {
    called: BTreeSet<String>,
}

#[derive(Default)]
struct NamedCalls {
    called: BTreeSet<String>,
}

impl<'ast> Visit<'ast> for NamedCalls {
    fn visit_expr_call(&mut self, expression: &'ast ExprCall) {
        if let Expr::Path(path) = expression.func.as_ref() {
            if let Some(segment) = path.path.segments.last() {
                self.called.insert(segment.ident.to_string());
            }
        }
        visit::visit_expr_call(self, expression);
    }
}

impl<'ast> Visit<'ast> for GateCalls {
    fn visit_expr_call(&mut self, expression: &'ast ExprCall) {
        if let Expr::Path(path) = expression.func.as_ref() {
            if let Some(segment) = path.path.segments.last() {
                if segment.ident == "read"
                    || segment.ident == "credential_read"
                    || segment.ident == "write"
                    || segment.ident == "transfer"
                {
                    self.called.insert(segment.ident.to_string());
                }
            }
        }
        visit::visit_expr_call(self, expression);
    }
}

fn runtime_gate_imports(tree: &UseTree, prefix: &mut Vec<String>, gates: &mut BTreeSet<String>) {
    match tree {
        UseTree::Path(path) => {
            prefix.push(path.ident.to_string());
            runtime_gate_imports(&path.tree, prefix, gates);
            prefix.pop();
        }
        UseTree::Name(name) => {
            let gate = name.ident.to_string();
            if prefix.last().is_some_and(|segment| segment == "runtime")
                && (gate == "read"
                    || gate == "credential_read"
                    || gate == "write"
                    || gate == "transfer")
            {
                gates.insert(gate);
            }
        }
        UseTree::Group(group) => {
            for item in &group.items {
                runtime_gate_imports(item, prefix, gates);
            }
        }
        UseTree::Rename(rename) => {
            let original = rename.ident.to_string();
            if prefix.last().is_some_and(|segment| segment == "runtime")
                && (original == "read"
                    || original == "credential_read"
                    || original == "write"
                    || original == "transfer")
            {
                gates.insert(rename.rename.to_string());
            }
        }
        UseTree::Glob(_) => {}
    }
}

fn source_runtime_gates(file: &syn::File) -> BTreeSet<String> {
    let mut gates = BTreeSet::new();
    for item in &file.items {
        if let Item::Use(item) = item {
            runtime_gate_imports(&item.tree, &mut Vec::new(), &mut gates);
        }
    }
    gates
}

#[derive(Default)]
struct StateRepositoryType {
    in_state: bool,
    has_repository: bool,
}

impl<'ast> Visit<'ast> for StateRepositoryType {
    fn visit_type_path(&mut self, path: &'ast TypePath) {
        if path
            .path
            .segments
            .iter()
            .any(|segment| segment.ident == "State")
        {
            let previous = self.in_state;
            self.in_state = true;
            visit::visit_type_path(self, path);
            self.in_state = previous;
            return;
        }
        if self.in_state
            && path
                .path
                .segments
                .iter()
                .any(|segment| segment.ident == "Repository" || segment.ident == "ActiveRepo")
        {
            self.has_repository = true;
        }
        visit::visit_type_path(self, path);
    }
}

#[derive(Default)]
struct RegisteredCommandNames {
    names: Vec<String>,
}

impl<'ast> Visit<'ast> for RegisteredCommandNames {
    fn visit_expr_macro(&mut self, expression: &'ast ExprMacro) {
        if expression
            .mac
            .path
            .segments
            .last()
            .is_some_and(|segment| segment.ident == "collect_commands")
        {
            let parser = Punctuated::<Path, Token![,]>::parse_terminated;
            let paths = parser
                .parse2(expression.mac.tokens.clone())
                .expect("registered command paths must parse");
            self.names.extend(paths.iter().filter_map(|path| {
                path.segments
                    .last()
                    .map(|segment| segment.ident.to_string())
            }));
        }
        visit::visit_expr_macro(self, expression);
    }
}

fn registered_command_names() -> Vec<String> {
    let source = include_str!("lib.rs");
    let file = syn::parse_file(source).expect("application entry point must parse as Rust");
    let mut visitor = RegisteredCommandNames::default();
    visitor.visit_file(&file);
    visitor.names
}

/// Whether `path` is exactly the plain, argument-free path `expected`.
fn is_exact_plain_path(path: &syn::Path, expected: &[&str]) -> bool {
    path.leading_colon.is_none()
        && path.segments.len() == expected.len()
        && path
            .segments
            .iter()
            .zip(expected)
            .all(|(segment, name)| segment.ident == name && segment.arguments.is_none())
}

/// Accepts only `tauri::State<'_, crate::commands::github::CredentialService>`:
/// full paths, no qualified self, one `'_` lifetime and one service type. A
/// suffix match would also accept `other::CredentialService`.
fn is_credential_service_state(argument: &syn::FnArg) -> bool {
    let syn::FnArg::Typed(argument) = argument else {
        return false;
    };
    let syn::Type::Path(type_path) = argument.ty.as_ref() else {
        return false;
    };
    if type_path.qself.is_some() {
        return false;
    }
    let path = &type_path.path;
    if path.leading_colon.is_some() || path.segments.len() != 2 {
        return false;
    }
    let (Some(tauri), Some(state)) = (path.segments.first(), path.segments.last()) else {
        return false;
    };
    if tauri.ident != "tauri" || !tauri.arguments.is_none() || state.ident != "State" {
        return false;
    }
    let syn::PathArguments::AngleBracketed(arguments) = &state.arguments else {
        return false;
    };
    if arguments.colon2_token.is_some() || arguments.args.len() != 2 {
        return false;
    }
    let mut args = arguments.args.iter();
    let (Some(syn::GenericArgument::Lifetime(lifetime)), Some(syn::GenericArgument::Type(service))) =
        (args.next(), args.next())
    else {
        return false;
    };
    if lifetime.ident != "_" {
        return false;
    }
    let syn::Type::Path(service) = service else {
        return false;
    };
    service.qself.is_none()
        && is_exact_plain_path(
            &service.path,
            &["crate", "commands", "github", "CredentialService"],
        )
}

fn credential_command_parameters_are_private_state_only(function: &ItemFn) -> bool {
    function.sig.inputs.len() == 1 && function.sig.inputs.iter().all(is_credential_service_state)
}

#[test]
fn every_tauri_command_runs_through_the_runtime_gate() {
    let (commands, gates_by_command) = command_functions();
    for (name, function) in commands {
        let mut gate = GateCalls::default();
        gate.visit_block(&function.block);
        let imports = gates_by_command
            .get(&name)
            .expect("command source gate imports exist");
        let exception = COMMAND_GATE_EXCEPTIONS
            .iter()
            .find(|(command, _reason)| *command == name);
        assert!(
            gate.called.iter().any(|call| imports.contains(call)) || exception.is_some(),
            "{name} must call its runtime gate or have a named exception"
        );
        if let Some((_, reason)) = exception {
            assert!(!reason.trim().is_empty(), "{name} exception needs a reason");
        }
    }
}

#[test]
fn release_commands_use_the_contract_gate_and_authorize_the_repository() {
    let (commands, _) = command_functions();
    for (name, expected_gate) in [
        ("get_releases", "transfer"),
        ("get_cached_releases", "read"),
        ("get_release_assets", "transfer"),
        ("fetch_tag", "write"),
        ("download_release_asset", "transfer"),
    ] {
        let function = commands.get(name).expect("release command must exist");
        let mut calls = GateCalls::default();
        calls.visit_block(&function.block);
        assert!(
            calls.called.contains(expected_gate),
            "{name} must use {expected_gate}"
        );
        let mut named_calls = NamedCalls::default();
        named_calls.visit_block(&function.block);
        assert!(
            named_calls.called.contains("with_repo"),
            "{name} must authorize with_repo"
        );
    }
    let cancel = commands
        .get("cancel_transfer")
        .expect("cancel command must exist");
    let mut calls = GateCalls::default();
    calls.visit_block(&cancel.block);
    assert!(calls.called.is_empty(), "cancel_transfer must bypass gates");
    let mut named_calls = NamedCalls::default();
    named_calls.visit_block(&cancel.block);
    assert!(named_calls.called.contains("with_repo"));
}

#[test]
fn commands_reading_the_stored_token_use_the_credential_gate() {
    let (commands, _) = command_functions();
    for name in [
        "has_github_token",
        "has_gitlab_token",
        "list_github_repositories",
        "github_repository_owners",
    ] {
        let function = commands
            .get(name)
            .unwrap_or_else(|| panic!("{name} must be a registered command"));
        let mut calls = GateCalls::default();
        calls.visit_block(&function.block);
        assert!(
            calls.called.contains("credential_read"),
            "{name} must use credential_read"
        );
        assert!(
            !calls.called.contains("read"),
            "{name} must not share the Git read gate"
        );
    }
}

#[test]
fn tauri_state_never_holds_a_repository_handle() {
    for (name, function) in command_functions().0 {
        let mut visitor = StateRepositoryType::default();
        visitor.visit_signature(&function.sig);
        assert!(
            !visitor.has_repository,
            "{name} must not receive Repository or ActiveRepo through tauri::State"
        );
    }
}

#[test]
fn ipc_registry_matches_every_command_and_safe_handlers_dispatch() {
    let commands = command_functions().0;
    let registered = registered_command_names();
    assert_eq!(registered.len(), commands.len());
    assert_eq!(
        registered.iter().collect::<BTreeSet<_>>().len(),
        registered.len(),
        "the command registry must not contain duplicates"
    );
    for name in &registered {
        assert!(
            commands.contains_key(name),
            "registered unknown command {name}"
        );
    }

    let webview = super::repository_tests::test_webview();
    let unknown = super::repository_tests::invoke(
        &webview,
        "gitcanvas_dispatch_probe_not_registered",
        serde_json::json!({}),
    )
    .expect_err("an unregistered command must fail");

    // Never execute credential deletion, keychain access, or a live GitHub
    // request in a test. Their registry entries are checked against every
    // command attribute above; all other handlers pass through real IPC.
    let credential_state_commands = ["forget_github_token", "has_github_token"];
    let mut dispatched = 0;
    for name in registered {
        let function = commands.get(&name).expect("registered command exists");
        if credential_state_commands.contains(&name.as_str()) {
            assert!(
                credential_command_parameters_are_private_state_only(function),
                "{name} may receive only its private CredentialService State, not IPC arguments"
            );
            let result = super::repository_tests::invoke(&webview, &name, serde_json::json!({}));
            assert!(
                result.is_ok(),
                "{name} must dispatch with an empty IPC payload"
            );
            continue;
        }
        if LIVE_GITHUB_COMMANDS.contains(&name.as_str()) {
            continue;
        }
        let result = super::repository_tests::invoke(&webview, &name, serde_json::json!({}));
        if let Err(error) = result {
            assert_ne!(error, unknown, "{name} was not dispatched by Tauri");
        }
        dispatched += 1;
    }
    assert_eq!(
        dispatched,
        commands.len() - credential_state_commands.len() - LIVE_GITHUB_COMMANDS.len()
    );
}

#[test]
fn credential_service_state_rejects_noncanonical_types() {
    let commands = command_functions().0;
    let has = commands.get("has_github_token").unwrap();
    assert!(credential_command_parameters_are_private_state_only(has));
    assert!(credential_command_parameters_are_private_state_only(
        commands.get("forget_github_token").unwrap()
    ));

    let mut extra_argument = has.clone();
    extra_argument
        .sig
        .inputs
        .push(syn::parse_quote!(token: String));
    assert!(!credential_command_parameters_are_private_state_only(
        &extra_argument
    ));

    let mut wrong_state = has.clone();
    wrong_state.sig.inputs.clear();
    wrong_state
        .sig
        .inputs
        .push(syn::parse_quote!(service: tauri::State<'_, CacheRoot>));
    assert!(!credential_command_parameters_are_private_state_only(
        &wrong_state
    ));

    for rejected in [
        "service: tauri::State<'_, otra::CredentialService>",
        "service: tauri::State<'_, other::CredentialService>",
        "service: otra::State<'_, crate::commands::github::CredentialService>",
        "service: tauri::State<'_, crate::other::CredentialService>",
        "service: tauri::State<'_, CredentialService>",
        "service: tauri::State<'_, commands::github::CredentialService>",
        "service: State<'_, crate::commands::github::CredentialService>",
        "service: other::State<'_, crate::commands::github::CredentialService>",
        "service: tauri::State<'_, crate::commands::github::CredentialService, Extra>",
        "service: tauri::State<crate::commands::github::CredentialService>",
        "service: tauri::State<'static, crate::commands::github::CredentialService>",
        "service: tauri::State<'_, crate::commands::github::CredentialService<T>>",
        "service: tauri::State<'_, <T as Trait>::CredentialService>",
        "service: tauri::State<'_, ::crate::commands::github::CredentialService>",
        "service: &crate::commands::github::CredentialService",
    ] {
        let mut candidate = has.clone();
        candidate.sig.inputs.clear();
        candidate
            .sig
            .inputs
            .push(syn::parse_str::<syn::FnArg>(rejected).unwrap());
        assert!(
            !credential_command_parameters_are_private_state_only(&candidate),
            "accepted {rejected}"
        );
    }

    assert!(commands
        .get("list_github_repositories")
        .unwrap()
        .sig
        .inputs
        .is_empty());
}

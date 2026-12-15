#![allow(
    clippy::unwrap_used,
    clippy::expect_used,
    clippy::panic,
    clippy::indexing_slicing
)]
//! Repository creation against a loopback server: no network and no real token.

use std::{
    io::{BufRead, BufReader, Read, Write},
    net::TcpListener,
    sync::mpsc,
    thread,
};

use gitcanvas_core::{
    error::AppError,
    github::{
        api::GitHubClient,
        create::{CreationOutcome, RepositoryOwner, RepositoryOwners, RepositoryStatus},
    },
};

/// A request as the server received it.
struct Request {
    head: String,
    body: String,
}

/// Answers requests with canned responses, in order, and records every one that
/// arrives. Requests beyond the script get a 500, so an extra one is visible.
fn fake_github(responses: &[(u16, &'static str)]) -> (GitHubClient, mpsc::Receiver<Request>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let base_url = format!("http://{}", listener.local_addr().unwrap());
    let (sender, requests) = mpsc::channel();
    let responses = responses.to_vec();

    thread::spawn(move || {
        let mut responses = responses.into_iter();
        for stream in listener.incoming() {
            let mut stream = stream.unwrap();
            let mut reader = BufReader::new(stream.try_clone().unwrap());
            let mut head = String::new();
            let mut length = 0;
            loop {
                let mut line = String::new();
                if reader.read_line(&mut line).unwrap() == 0 || line == "\r\n" {
                    break;
                }
                if let Some((name, value)) = line.split_once(':') {
                    if name.eq_ignore_ascii_case("content-length") {
                        length = value.trim().parse().unwrap();
                    }
                }
                head.push_str(&line);
            }
            let mut received = vec![0; length];
            reader.read_exact(&mut received).unwrap();
            // Recorded before replying: once the client returns, all are queued.
            let recorded = sender.send(Request {
                head,
                body: String::from_utf8(received).unwrap(),
            });
            if recorded.is_err() {
                break;
            }
            let (status, body) = responses.next().unwrap_or((500, ""));
            write!(
                stream,
                "HTTP/1.1 {status} Canned\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",
                body.len()
            )
            .unwrap();
        }
    });

    let client = GitHubClient::with_base_url("test-token".to_owned(), base_url).unwrap();
    (client, requests)
}

/// The method and path of each request received so far.
fn lines(requests: &[Request]) -> Vec<&str> {
    requests
        .iter()
        .map(|request| {
            let line = request.head.lines().next().unwrap();
            line.strip_suffix(" HTTP/1.1").unwrap()
        })
        .collect()
}

const USER: (u16, &str) = (200, r#"{"login":"someone","name":null}"#);
const MISSING: (u16, &str) = (404, "");
const FOUND: (u16, &str) = (
    200,
    r#"{"full_name":"Someone/Demo","clone_url":"https://github.com/someone/demo.git"}"#,
);
const CREATED: &str = r#"{"name":"demo","full_name":"someone/demo","clone_url":"https://github.com/someone/demo.git"}"#;

fn exists() -> CreationOutcome {
    CreationOutcome::Exists {
        clone_url: "https://github.com/someone/demo.git".to_owned(),
    }
}

fn create(client: &GitHubClient) -> Result<CreationOutcome, AppError> {
    client.create_repository(&RepositoryOwner::Account, "demo", true)
}

#[test]
fn owners_come_from_account_and_repositories() {
    // A full first page, so that the second one has to be asked for.
    let full_page = vec![r#"{"owner":{"login":"zeta","type":"Organization"}}"#; 100].join(",");
    let full_page: &'static str = format!("[{full_page}]").leak();
    let last_page = r#"[
        {"owner":{"login":"someone","type":"User"}},
        {"owner":{"login":"a-colleague","type":"User"}},
        {"owner":{"login":"CITTVM","type":"Organization"}},
        {"owner":{"login":"zeta","type":"Organization"}}
    ]"#;
    let (client, requests) = fake_github(&[USER, (200, full_page), (200, last_page)]);

    let owners = client.repository_owners().unwrap();

    assert_eq!(
        owners,
        RepositoryOwners {
            account: "someone".to_owned(),
            organizations: vec!["CITTVM".to_owned(), "zeta".to_owned()],
        }
    );
    // The exact list of requests also shows that `/user/orgs` is never asked.
    let requests: Vec<_> = requests.try_iter().collect();
    assert_eq!(
        lines(&requests),
        [
            "GET /user",
            "GET /user/repos?per_page=100&page=1&affiliation=owner,collaborator,organization_member",
            "GET /user/repos?per_page=100&page=2&affiliation=owner,collaborator,organization_member",
        ]
    );
}

#[test]
fn create_in_account_is_private_and_empty() {
    let (client, requests) = fake_github(&[USER, MISSING, (201, CREATED)]);

    let CreationOutcome::Created {
        repository: created,
    } = create(&client).unwrap()
    else {
        panic!("the repository should have been created");
    };

    assert_eq!(created.clone_url, "https://github.com/someone/demo.git");
    assert_eq!(created.full_name, "someone/demo");
    assert_eq!(created.name, "demo");
    let requests: Vec<_> = requests.try_iter().collect();
    assert_eq!(
        lines(&requests),
        ["GET /user", "GET /repos/someone/demo", "POST /user/repos"]
    );
    let request = &requests[2];
    assert!(request
        .head
        .to_ascii_lowercase()
        .contains("authorization: bearer test-token\r\n"));
    let body: serde_json::Value = serde_json::from_str(&request.body).unwrap();
    assert_eq!(
        body,
        serde_json::json!({ "name": "demo", "private": true, "auto_init": false })
    );
}

#[test]
fn create_in_organization_uses_org_endpoint() {
    let (client, requests) = fake_github(&[MISSING, (201, CREATED)]);

    client
        .create_repository(
            &RepositoryOwner::Organization("CITTVM".to_owned()),
            "demo",
            true,
        )
        .unwrap();

    let requests: Vec<_> = requests.try_iter().collect();
    assert_eq!(
        lines(&requests),
        ["GET /repos/CITTVM/demo", "POST /orgs/CITTVM/repos"]
    );
}

#[test]
fn existing_name_is_not_created_again() {
    let (client, requests) = fake_github(&[USER, FOUND]);

    assert_eq!(create(&client).unwrap(), exists());

    let requests: Vec<_> = requests.try_iter().collect();
    assert_eq!(lines(&requests), ["GET /user", "GET /repos/someone/demo"]);
}

#[test]
fn redirected_old_name_is_free() {
    let renamed =
        r#"{"full_name":"someone/renamed","clone_url":"https://github.com/someone/renamed.git"}"#;
    let (client, _requests) = fake_github(&[USER, (200, renamed)]);

    let status = client
        .repository_status(&RepositoryOwner::Account, "demo")
        .unwrap();

    assert_eq!(status, RepositoryStatus::Missing);
}

#[test]
fn conflict_rechecks_once() {
    let (client, requests) = fake_github(&[USER, MISSING, (422, ""), USER, FOUND]);

    assert_eq!(create(&client).unwrap(), exists());

    let requests: Vec<_> = requests.try_iter().collect();
    assert_eq!(
        lines(&requests),
        [
            "GET /user",
            "GET /repos/someone/demo",
            "POST /user/repos",
            "GET /user",
            "GET /repos/someone/demo",
        ]
    );

    // Still free after the 422: the refusal is reported, with nothing resent.
    let (client, requests) = fake_github(&[USER, MISSING, (422, ""), USER, MISSING]);

    assert!(matches!(
        create(&client).unwrap_err(),
        AppError::InvalidInput(_)
    ));
    assert_eq!(requests.try_iter().count(), 5);
}

#[test]
fn auth_errors_are_not_retried() {
    for (status, expected) in [(401, "token is invalid"), (403, "lacks permission")] {
        let (client, requests) = fake_github(&[USER, MISSING, (status, "")]);

        let error = create(&client).unwrap_err();

        assert!(
            matches!(&error, AppError::Auth(message) if message.contains(expected)),
            "{status}: {error:?}"
        );
        let requests: Vec<_> = requests.try_iter().collect();
        assert_eq!(
            lines(&requests),
            ["GET /user", "GET /repos/someone/demo", "POST /user/repos"]
        );
    }

    // Refused already at the lookup: reported the same way, with no POST.
    let organization = RepositoryOwner::Organization("CITTVM".to_owned());
    for (responses, expected) in [
        ([(401, ""), (401, "")], "token is invalid"),
        ([(403, ""), USER], "lacks permission"),
    ] {
        let (client, requests) = fake_github(&responses);

        let error = client
            .create_repository(&organization, "demo", true)
            .unwrap_err();

        assert!(
            matches!(&error, AppError::Auth(message) if message.contains(expected)),
            "{error:?}"
        );
        let requests: Vec<_> = requests.try_iter().collect();
        assert_eq!(lines(&requests), ["GET /repos/CITTVM/demo", "GET /user"]);
    }
}

#[test]
fn invalid_name_sends_no_request() {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    listener.set_nonblocking(true).unwrap();
    let base_url = format!("http://{}", listener.local_addr().unwrap());
    let client = GitHubClient::with_base_url("test-token".to_owned(), base_url).unwrap();
    let too_long = "a".repeat(101);

    for name in [
        "",
        ".",
        "..",
        "with space",
        "a/b",
        "ñandú",
        "x.git",
        "x.GIT",
        &too_long,
    ] {
        let error = client
            .create_repository(&RepositoryOwner::Account, name, true)
            .unwrap_err();
        assert!(matches!(error, AppError::InvalidInput(_)), "{name:?}");
    }
    for login in ["", "..", "org/repos", "org?x=1"] {
        let error = client
            .create_repository(
                &RepositoryOwner::Organization(login.to_owned()),
                "demo",
                true,
            )
            .unwrap_err();
        assert!(matches!(error, AppError::InvalidInput(_)), "{login:?}");
    }

    // The client is synchronous: any connection it opened would be queued by now.
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

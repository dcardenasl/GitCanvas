#![cfg_attr(
    test,
    allow(
        clippy::unwrap_used,
        clippy::expect_used,
        clippy::panic,
        clippy::indexing_slicing
    )
)]

//! Git domain logic for GitCanvas.
//!
//! This crate reads repositories and answers questions about them: what
//! commits exist, which refs point where, what a commit changed. It knows
//! nothing about Tauri, about IPC, or about the user interface, and it must
//! stay that way — `src-tauri` depends on this crate, never the reverse.
//!
//! Everything here is synchronous and blocking, because libgit2 is. Callers
//! are responsible for moving that work off the UI thread; in the Tauri layer
//! that means `tauri::async_runtime::spawn_blocking`.

pub mod actions;
pub mod authors;
pub mod blob;
pub mod branches;
pub mod commit_tree;
pub mod diff;
pub mod error;
pub mod fetch;
pub mod file_history;
mod file_identity;
pub mod github;
pub mod gitlab;
pub mod history;
pub mod image;
mod pagination;
pub mod provider;
pub mod recovery;
pub mod refs;
pub mod releases;
pub mod repo_setup;
pub mod repository;
pub mod retry;
pub mod stash;
pub mod stash_write;
mod text;
pub mod watch;
pub mod workspace;
pub mod worktree;
pub mod worktrees;
pub mod write_lock;

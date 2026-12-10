//! GitHub integration.
//!
//! The REST API is used to validate a token, list the repositories it can reach,
//! create an empty repository and read release metadata. Every commit, branch and tag the graph shows
//! comes from a local clone read through libgit2 — one data path, not two.

pub mod api;
pub mod cache;
pub mod clone;
pub mod create;
pub mod credentials;

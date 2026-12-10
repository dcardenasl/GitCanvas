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
    time::Duration,
};

use gitcanvas_core::{
    error::AppError,
    github::{api::GitHubClient, create::RepositoryOwner},
};

/// A request as the server received it.
struct Request {
    head: String,
    body: String,
}

/// Replies to one request with a canned response and records what arrived.
fn fake_github(status: u16, body: &'static str) -> (GitHubClient, mpsc::Receiver<Request>) {
    let listener = TcpListener::bind("127.0.0.1:0").unwrap();
    let base_url = format!("http://{}", listener.local_addr().unwrap());
    let (sender, requests) = mpsc::channel();

    thread::spawn(move || {
        let (mut stream, _) = listener.accept().unwrap();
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
        sender
            .send(Request {
                head,
                body: String::from_utf8(received).unwrap(),
            })
            .unwrap();
        write!(
            stream,
            "HTTP/1.1 {status} Canned\r\nConnection: close\r\nContent-Length: {}\r\n\r\n{body}",
            body.len()
        )
        .unwrap();
    });

    let client = GitHubClient::with_base_url("test-token".to_owned(), base_url).unwrap();
    (client, requests)
}

fn received(requests: &mpsc::Receiver<Request>) -> Request {
    requests
        .recv_timeout(Duration::from_secs(5))
        .expect("the client should have made a request")
}

const CREATED: &str = r#"{"name":"demo","full_name":"someone/demo","clone_url":"https://github.com/someone/demo.git"}"#;

#[test]
fn create_in_account_is_private_and_empty() {
    let (client, requests) = fake_github(201, CREATED);

    let created = client
        .create_repository(&RepositoryOwner::Account, "demo", true)
        .unwrap();

    assert_eq!(created.clone_url, "https://github.com/someone/demo.git");
    assert_eq!(created.full_name, "someone/demo");
    assert_eq!(created.name, "demo");
    let request = received(&requests);
    assert!(request.head.starts_with("POST /user/repos HTTP/1.1\r\n"));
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
    let (client, requests) = fake_github(201, CREATED);

    client
        .create_repository(
            &RepositoryOwner::Organization("CITTVM".to_owned()),
            "demo",
            true,
        )
        .unwrap();

    assert!(received(&requests)
        .head
        .starts_with("POST /orgs/CITTVM/repos HTTP/1.1\r\n"));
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

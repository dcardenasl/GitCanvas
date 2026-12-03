//! GitHub release source selection and release operations.

pub mod assets;
mod cache;
pub mod download;
pub mod list;
mod provider;
mod source;

pub use assets::{
    get_release_assets, resolve_release_asset, ProviderReleaseAssetInfo, ReleaseAssetInfo,
    ReleaseAssetList,
};
#[cfg(feature = "e2e")]
pub use assets::{get_release_assets_with_e2e_client, resolve_release_asset_with_e2e_client};
pub use list::{get_cached_releases, get_releases, ReleaseInfo, ReleaseList, ReleaseListEntry};
#[cfg(feature = "e2e")]
pub use list::{get_releases_with_e2e_client, get_releases_with_e2e_transport};
pub use provider::{GitlabReleaseRecord, ProviderCapabilities, ProviderRelease, ReleaseKey};
pub(crate) use source::select_source_remote;
pub use source::{select_source, ReleaseSource};

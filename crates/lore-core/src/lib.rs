use std::fmt;

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DomainError {
    EmptyId(&'static str),
    InvalidDigest(String),
    InvalidPage(u32),
    InvalidSpan { start: usize, end: usize },
    InvalidLineRange { start_line: u32, end_line: u32 },
}

impl fmt::Display for DomainError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::EmptyId(kind) => write!(f, "{kind} must not be empty or whitespace"),
            Self::InvalidDigest(val) => {
                write!(f, "content digest must be 64 lowercase hex chars, got {val:?}")
            }
            Self::InvalidPage(page) => write!(f, "PDF page numbers are 1-based, got {page}"),
            Self::InvalidSpan { start, end } => {
                write!(f, "invalid byte span: start ({start}) > end ({end})")
            }
            Self::InvalidLineRange {
                start_line,
                end_line,
            } => write!(
                f,
                "invalid 1-based line range: start ({start_line})..end ({end_line})"
            ),
        }
    }
}

impl std::error::Error for DomainError {}

fn validate_non_empty(kind: &'static str, raw: impl Into<String>) -> Result<String, DomainError> {
    let value = raw.into();
    if value.trim().is_empty() {
        return Err(DomainError::EmptyId(kind));
    }
    Ok(value)
}

/// Serde for string newtypes goes through the validating constructor, so stored
/// or imported values can never bypass the domain rules.
macro_rules! validated_string_serde {
    ($ty:ident, $ctor:path) => {
        impl TryFrom<String> for $ty {
            type Error = DomainError;
            fn try_from(raw: String) -> Result<Self, Self::Error> {
                $ctor(raw)
            }
        }

        impl From<$ty> for String {
            fn from(value: $ty) -> String {
                value.0
            }
        }
    };
}

validated_string_serde!(SourceId, SourceId::new);
validated_string_serde!(ContentDigest, ContentDigest::parse);
validated_string_serde!(SourceVersionId, SourceVersionId::new);
validated_string_serde!(NoteId, NoteId::new);
validated_string_serde!(CitationId, CitationId::new);

/// Logical identity for a source document across revisions.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct SourceId(String);

impl SourceId {
    pub fn new(raw: impl Into<String>) -> Result<Self, DomainError> {
        Ok(Self(validate_non_empty("SourceId", raw)?))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Lowercase 64-hex SHA-256 digest of immutable source bytes.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct ContentDigest(String);

impl ContentDigest {
    pub fn from_bytes(bytes: &[u8]) -> Self {
        let mut hasher = Sha256::new();
        hasher.update(bytes);
        let digest = hasher.finalize();
        let mut hex = String::with_capacity(64);
        for byte in digest {
            use fmt::Write as _;
            let _ = write!(&mut hex, "{byte:02x}");
        }
        Self(hex)
    }

    pub fn parse(raw: impl Into<String>) -> Result<Self, DomainError> {
        let value = raw.into();
        if value.len() != 64
            || !value
                .bytes()
                .all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
        {
            return Err(DomainError::InvalidDigest(value));
        }
        Ok(Self(value))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Immutable identity for a specific imported version of a source.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct SourceVersionId(String);

impl SourceVersionId {
    pub fn new(raw: impl Into<String>) -> Result<Self, DomainError> {
        Ok(Self(validate_non_empty("SourceVersionId", raw)?))
    }

    /// Deterministically derive a version identity from logical source + byte digest.
    pub fn from_source_and_digest(source_id: &SourceId, digest: &ContentDigest) -> Self {
        Self(format!("{}@sha256:{}", source_id.as_str(), digest.as_str()))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Stable note identity preserved across renames and edits.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct NoteId(String);

impl NoteId {
    pub fn new(raw: impl Into<String>) -> Result<Self, DomainError> {
        Ok(Self(validate_non_empty("NoteId", raw)?))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Stable identity for an explicit citation record.
#[derive(Debug, Clone, PartialEq, Eq, Hash, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(try_from = "String", into = "String")]
pub struct CitationId(String);

impl CitationId {
    pub fn new(raw: impl Into<String>) -> Result<Self, DomainError> {
        Ok(Self(validate_non_empty("CitationId", raw)?))
    }

    pub fn as_str(&self) -> &str {
        &self.0
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum MediaType {
    Pdf,
    Markdown,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum ExtractionStatus {
    Complete,
    Partial { reason: String },
    Unsupported { reason: String },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "RawByteSpan")]
pub struct ByteSpan {
    pub start: usize,
    pub end: usize,
}

impl ByteSpan {
    pub fn new(start: usize, end: usize) -> Result<Self, DomainError> {
        if start > end {
            return Err(DomainError::InvalidSpan { start, end });
        }
        Ok(Self { start, end })
    }
}

#[derive(Deserialize)]
struct RawByteSpan {
    start: usize,
    end: usize,
}

impl TryFrom<RawByteSpan> for ByteSpan {
    type Error = DomainError;
    fn try_from(raw: RawByteSpan) -> Result<Self, Self::Error> {
        Self::new(raw.start, raw.end)
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(try_from = "RawByteLineSpan")]
pub struct ByteLineSpan {
    pub byte_span: ByteSpan,
    pub start_line: u32,
    pub end_line: u32,
}

impl ByteLineSpan {
    pub fn new(
        start_byte: usize,
        end_byte: usize,
        start_line: u32,
        end_line: u32,
    ) -> Result<Self, DomainError> {
        let byte_span = ByteSpan::new(start_byte, end_byte)?;
        if start_line == 0 || end_line < start_line {
            return Err(DomainError::InvalidLineRange {
                start_line,
                end_line,
            });
        }
        Ok(Self {
            byte_span,
            start_line,
            end_line,
        })
    }
}

#[derive(Deserialize)]
struct RawByteLineSpan {
    byte_span: ByteSpan,
    start_line: u32,
    end_line: u32,
}

impl TryFrom<RawByteLineSpan> for ByteLineSpan {
    type Error = DomainError;
    fn try_from(raw: RawByteLineSpan) -> Result<Self, Self::Error> {
        Self::new(
            raw.byte_span.start,
            raw.byte_span.end,
            raw.start_line,
            raw.end_line,
        )
    }
}

/// Typed anchor bound strictly to one immutable `SourceVersionId`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case", try_from = "RawCitationAnchor")]
pub enum CitationAnchor {
    PdfPage {
        page: u32,
        text_range: Option<ByteSpan>,
    },
    MarkdownHeading {
        heading_path: Vec<String>,
        occurrence: u32,
        span: ByteLineSpan,
    },
}

impl CitationAnchor {
    pub fn pdf_page(page: u32, text_range: Option<ByteSpan>) -> Result<Self, DomainError> {
        if page == 0 {
            return Err(DomainError::InvalidPage(page));
        }
        Ok(Self::PdfPage { page, text_range })
    }
}

#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
enum RawCitationAnchor {
    PdfPage {
        page: u32,
        text_range: Option<ByteSpan>,
    },
    MarkdownHeading {
        heading_path: Vec<String>,
        occurrence: u32,
        span: ByteLineSpan,
    },
}

impl TryFrom<RawCitationAnchor> for CitationAnchor {
    type Error = DomainError;
    fn try_from(raw: RawCitationAnchor) -> Result<Self, Self::Error> {
        match raw {
            RawCitationAnchor::PdfPage { page, text_range } => Self::pdf_page(page, text_range),
            RawCitationAnchor::MarkdownHeading {
                heading_path,
                occurrence,
                span,
            } => Ok(Self::MarkdownHeading {
                heading_path,
                occurrence,
                span,
            }),
        }
    }
}

/// Read-only citation health classification; never mutates prose or retargets anchors.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum CitationHealth {
    Current,
    VersionBound { latest_version_id: SourceVersionId },
    MissingSource,
    Unresolved { reason: String },
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn digest_is_deterministic_and_separates_versions() {
        let source = SourceId::new("src-001").unwrap();
        let v1_digest = ContentDigest::from_bytes(b"# Draft v1\nEvidence A.\n");
        let v2_digest = ContentDigest::from_bytes(b"# Draft v2\nEvidence B.\n");
        let v1_repeat = ContentDigest::from_bytes(b"# Draft v1\nEvidence A.\n");

        assert_eq!(v1_digest, v1_repeat);
        assert_ne!(v1_digest, v2_digest);

        let v1_id = SourceVersionId::from_source_and_digest(&source, &v1_digest);
        let v2_id = SourceVersionId::from_source_and_digest(&source, &v2_digest);
        assert_ne!(v1_id, v2_id);
        assert!(v1_id.as_str().starts_with("src-001@sha256:"));
    }

    #[test]
    fn rejects_empty_ids_and_invalid_digests_or_spans() {
        assert_eq!(SourceId::new("   "), Err(DomainError::EmptyId("SourceId")));
        assert_eq!(NoteId::new(""), Err(DomainError::EmptyId("NoteId")));
        assert_eq!(
            SourceVersionId::new("\t\n"),
            Err(DomainError::EmptyId("SourceVersionId"))
        );
        assert!(ContentDigest::parse("not-a-digest").is_err());
        assert!(ContentDigest::parse("A".repeat(64)).is_err());
        assert_eq!(
            CitationAnchor::pdf_page(0, None),
            Err(DomainError::InvalidPage(0))
        );
        assert_eq!(
            ByteSpan::new(10, 5),
            Err(DomainError::InvalidSpan { start: 10, end: 5 })
        );
        assert_eq!(
            ByteLineSpan::new(0, 10, 0, 1),
            Err(DomainError::InvalidLineRange {
                start_line: 0,
                end_line: 1
            })
        );
    }

    #[test]
    fn citation_anchor_and_health_roundtrip_json() {
        let anchor = CitationAnchor::MarkdownHeading {
            heading_path: vec!["Findings".into(), "Timeline".into()],
            occurrence: 1,
            span: ByteLineSpan::new(12, 48, 3, 4).unwrap(),
        };
        let encoded = serde_json::to_string(&anchor).unwrap();
        let decoded: CitationAnchor = serde_json::from_str(&encoded).unwrap();
        assert_eq!(decoded, anchor);

        let health = CitationHealth::VersionBound {
            latest_version_id: SourceVersionId::new("src-001@sha256:abc").unwrap(),
        };
        let h_json = serde_json::to_string(&health).unwrap();
        let h_back: CitationHealth = serde_json::from_str(&h_json).unwrap();
        assert_eq!(h_back, health);
    }

    #[test]
    fn deserialization_enforces_constructor_rules() {
        let digest = ContentDigest::from_bytes(b"bytes");
        let json = serde_json::to_string(&digest).unwrap();
        assert_eq!(serde_json::from_str::<ContentDigest>(&json).unwrap(), digest);

        // Stored digests must not reach blob paths unless they are 64 lowercase hex chars.
        for bad in ["\"\"", "\"a\"", "\"../../etc\"", &format!("\"{}\"", "A".repeat(64))] {
            assert!(
                serde_json::from_str::<ContentDigest>(bad).is_err(),
                "accepted malformed digest {bad}"
            );
        }
        assert!(serde_json::from_str::<SourceId>("\"  \"").is_err());
        assert!(serde_json::from_str::<SourceVersionId>("\"\"").is_err());
        assert!(serde_json::from_str::<NoteId>("\"\\t\"").is_err());
        assert!(serde_json::from_str::<CitationId>("\"\"").is_err());

        let bad_anchors = [
            r#"{"kind":"pdf_page","page":0,"text_range":null}"#,
            r#"{"kind":"pdf_page","page":1,"text_range":{"start":9,"end":2}}"#,
            r#"{"kind":"markdown_heading","heading_path":["A"],"occurrence":1,
                "span":{"byte_span":{"start":0,"end":4},"start_line":0,"end_line":1}}"#,
            r#"{"kind":"markdown_heading","heading_path":["A"],"occurrence":1,
                "span":{"byte_span":{"start":0,"end":4},"start_line":3,"end_line":2}}"#,
        ];
        for bad in bad_anchors {
            assert!(
                serde_json::from_str::<CitationAnchor>(bad).is_err(),
                "accepted invalid anchor {bad}"
            );
        }
        let good = CitationAnchor::pdf_page(2, Some(ByteSpan::new(1, 5).unwrap())).unwrap();
        let back: CitationAnchor =
            serde_json::from_str(&serde_json::to_string(&good).unwrap()).unwrap();
        assert_eq!(back, good);
    }
}

from __future__ import annotations

import re
import unicodedata


_EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"  # symbols & pictographs
    "\U00002700-\U000027BF"  # dingbats
    "\U0001F600-\U0001F64F"  # emoticons
    "\U0001F900-\U0001F9FF"  # supplemental symbols
    "\U00002600-\U000026FF"  # misc symbols
    "\U0000FE0F"  # variation selector
    "\U0000200D"  # ZWJ
    "]+",
    flags=re.UNICODE,
)

# Markdown / decorative chars TTS should not speak
_MARKUP_RE = re.compile(r"[*_`#~\[\]{}<>|^\\/@=&+$%]+")

# Keep letters (incl. accents), digits, spaces, and spoken punctuation
_KEEP_RE = re.compile(r"[^\w\s.,;:!?¿¡'\"()\-/…]", flags=re.UNICODE)


def sanitize_for_speech(text: str) -> str:
    """Strip emojis, asterisks and special chars before TTS."""
    cleaned = _EMOJI_RE.sub("", text)
    cleaned = _MARKUP_RE.sub("", cleaned)

    # Drop leftover symbol/other chars not useful for speech
    out: list[str] = []
    for ch in cleaned:
        cat = unicodedata.category(ch)
        if cat in {"So", "Sk", "Sm", "Cn"}:
            continue
        out.append(ch)
    cleaned = "".join(out)

    cleaned = _KEEP_RE.sub("", cleaned)
    cleaned = re.sub(r"\s+([.,;:!?¿¡])", r"\1", cleaned)
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()

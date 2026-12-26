# Yap Voice Dictation for Zotero (Zotero 7, 8, 9, and 10)

Offline voice dictation and local audio file transcription inside [Zotero](https://www.zotero.org/) powered by on-device Whisper WebAssembly. Dictate literature notes straight into child notes attached to the selected paper, or transcribe recorded research interviews and lectures offline with zero API keys and zero cloud uploads.

## Features

- **Dictate directly into attached Zotero notes**: Right-click any paper, book, or PDF in Zotero and select **Dictate Note with Yap (Offline)...** (or open from **Tools > Yap: Offline Voice Dictation...**).
- **Paper-aware local vocabulary**: Automatically loads the selected item's title, author surnames, and tags locally so citations and technical terminology are spelled right when dictated.
- **Offline audio file transcription**: Pick any local `.m4a`, `.mp3`, `.wav`, `.ogg`, `.webm`, `.flac`, `.aac`, or `.mp4` interview or lecture recording to generate a timestamped Zotero note (`[MM:SS]`).
- **99 languages**: English (`whisper-base.en`), Chinese, German, French, Spanish, Japanese, Korean, and automatic 99-language detection.
- **Zero cloud uploads & zero API keys**: Speech recognition runs locally via Whisper WebAssembly. Loading the plugin makes zero network requests until your first dictation or transcription, when the SHA-256-verified ONNX runtime (~14 MB) and pinned Whisper weights (~77 MB Base or ~41 MB Tiny) download once to local cache.

## Installation

1. Download the latest `yap-zotero-1.0.1.xpi` from [Releases](https://github.com/founden-bot/yap-zotero/releases) or [yapapp.cc/zotero](https://yapapp.cc/zotero).
2. In Zotero, open **Tools > Plugins** (or **Add-ons**), click the gear icon, choose **Install Plugin From File...**, and select `yap-zotero-1.0.1.xpi`.

## Free vs Yap Pro

| Feature | Free (no account) | Yap Pro |
| --- | --- | --- |
| Live offline voice dictation | Unlimited | Unlimited |
| Paper title/author vocabulary | Included | Included |
| Local audio file transcription | Up to 10 minutes per file | Up to 240 minutes per file |
| Custom words | Up to 5 | Up to 1,000 |
| Saved voice templates | Up to 3 | Up to 500 |
| Native desktop & mobile apps | Separate trial | Included (macOS, Windows, iOS, Android) |

Learn more or get Yap Pro at [yapapp.cc/zotero#pro](https://yapapp.cc/zotero#pro).

## Research Workflows, IRB Privacy Sheet & Lab Team Lifetime Bundles

- **Literature synthesis & offline voice-to-prompt workflows (CC BY 4.0):** [yapapp.cc/workflows/obsidian-literature-synthesis](https://yapapp.cc/workflows/obsidian-literature-synthesis?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=workflows) and [founden-bot/offline-voice-coding-kit](https://github.com/founden-bot/offline-voice-coding-kit)
- **Research Lab & University Team Lifetime Bundles (pay once, zero renewals):** 3 ($267), 5 ($395), or 10 ($690) transferable Yap Pro seats on one Stripe invoice at [yapapp.cc/teams/lifetime](https://yapapp.cc/teams/lifetime?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=teams) with [printable IT, GDPR & HIPAA procurement one-pagers](https://yapapp.cc/procurement?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=procurement).

## License

MIT License. Copyright (c) 2026 O-mega Enterprise, Inc. (Yap).

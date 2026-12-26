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

## Try Offline Now or Own Yap Pro Lifetime (No Subscription Required)

Built for academic researchers & Zotero writers who want speech recognition that never leaves their device:

- **Try local audio-to-text in your browser (zero install, zero upload):** [yapapp.cc/audio-to-text](https://yapapp.cc/audio-to-text?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=demo)
- **3-Year Offline vs Cloud Cost Calculator & Playbooks:** [Savings Calculator](https://yapapp.cc/calculator?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=calculator) · [Hands-Free & Privacy Playbooks](https://yapapp.cc/playbooks/rsi-accessibility-hands-free-dictation?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=playbook)
- **Zero-Login Stripe Checkout:** [Own Yap Pro Lifetime ($99 launch through Jan 7, regular $129 once)](https://yapapp.cc/pricing?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=lifetime#prepaid) or [Team Lifetime Packs (3/5/10 seats with VAT/EIN invoice)](https://yapapp.cc/teams/lifetime?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=teams#order)

## Real Product Walkthrough Demos (Apple Silicon Mac)

- **[Watch Demo 1 (57s MP4): Offline Voice Coding, Live Local Browser Transcription & 3-Year Savings Calculator](https://youtu.be/LyuFIJhJ3Yo) ([MP4 download](https://github.com/founden-bot/offline-voice-coding-kit/releases/download/v1.2.0/yap-offline-voice-coding-mac-demo.mp4))**
- **[Watch Demo 2 (60s MP4): Private Offline Dictation for Writers, Clinicians, HIPAA/GDPR Teams & Zero-Login Stripe Checkout](https://youtu.be/-yBC3hoR2hU) ([MP4 download](https://github.com/founden-bot/offline-voice-coding-kit/releases/download/v1.2.0/yap-private-mac-dictation-teams-demo.mp4))**

## License

MIT License. Copyright (c) 2026 O-mega Enterprise, Inc. (Yap).

- **Self-hosted Nextcloud & LibreOffice Writer:** [Yap for Nextcloud (AGPL-3.0, browser-local Whisper, zero GPU server)](https://yapapp.cc/nextcloud?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=nextcloud) ([Deutsch](https://yapapp.cc/de/nextcloud)) and [Yap for LibreOffice Writer (.oxt, MIT)](https://yapapp.cc/libreoffice?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero&utm_content=libreoffice) ([Deutsch](https://yapapp.cc/de/libreoffice)).

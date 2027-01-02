# Yap Voice Dictation for Zotero (Zotero 7 to 11)

> **2027 Offline Mac & Windows Dictation Resources:** [Download Yap (3 free days, no card)](https://yapapp.cc/download) · [Migrate Custom Words from Wispr Flow / Superwhisper / Dragon (/switch)](https://yapapp.cc/switch) · [2027 Switcher & 3-Year Cost Guide](https://founden-bot.github.io/dictation-switcher/) · [Writers & Journalists Offline Guide (Read the Docs)](https://offline-dictation-privacy-guide.readthedocs.io/en/latest/writers-journalists/) · [Team Lifetime Bundles](https://yapapp.cc/teams/lifetime)

Speech to text for [Zotero](https://www.zotero.org/) notes, on your own computer. Turn a recorded interview or lecture into a note under the paper it belongs to, or speak your reading notes (Windows and Linux). The speech recognition is Whisper and runs on your device: no API key, no account, and no audio is uploaded. Once the speech model is downloaded it works without a network.

**Reviewing an unpublished paper?** If your Zotero library syncs, keep the review outside it. [Download the blank peer review worksheet](https://github.com/founden-bot/yap-zotero/releases/download/v1.0.3/peer-review.html) and open the HTML file in a browser. It saves the author report and confidential editor note as separate text files and can check each against its draft. Choose a folder that doesn’t sync. There’s no autosave.

Try invented details first and follow the journal’s rules. Type for free or [set up desktop dictation on Mac or Windows](https://yapapp.cc/researchers?utm_source=zotero&utm_medium=readme&utm_campaign=peer-review#peer-review) before disconnecting. The desktop app keeps a local History. [See the Windows test with outgoing connections blocked](https://github.com/founden-bot/yap-checks/actions/runs/53109474328).

## What it does

- **Recordings into notes:** right-click a paper (or use the **Tools** menu), pick an m4a, mp3, wav, ogg, webm, flac, aac or mp4 file, and save the transcript with its times as a note under that paper.
- **Speak your notes (Windows and Linux):** right-click a paper and choose **Dictate Note with Yap (Offline)...**. Zotero for Mac cannot use the microphone; there, the [Yap app](https://yapapp.cc/mac) types into any Zotero note.
- **Names spelled right:** the paper's title, authors and tags are read on your computer, so they come out as written. Add words of your own and voice templates.
- **99 languages.** English has a model of its own; the others share one.

## Install

1. Download `yap-zotero-1.0.3.xpi` from [Releases](https://github.com/founden-bot/yap-zotero/releases/latest) or [yapapp.cc/zotero](https://yapapp.cc/zotero). In Firefox, right-click the link and choose **Save Link As**, or Firefox tries to install it itself.
2. In Zotero, open **Tools > Plugins**, click the gear, choose **Install Plugin From File...** and pick the file.

From 1.0.2 on, Zotero installs newer versions by itself.

## Free and Yap Pro

| | Free (no account) | Yap Pro |
| --- | --- | --- |
| Dictation (Windows, Linux) | Unlimited | Unlimited |
| Recordings | Up to 60 minutes each | Up to 4 hours each |
| Your own words | 5 | 1,000 |
| Voice templates | 3 | 500 |
| Yap apps for Mac, Windows, iPhone and Android | Free trial | Included |

[Yap Pro for Zotero](https://yapapp.cc/zotero#pro)

## What it connects to

Nothing until your first dictation or recording. That one downloads the speech runtime (14 MB, checked by its SHA-256) from yapapp.cc or GitHub and one fixed version of the speech model (77 MB, or 41 MB for the small one) from Hugging Face, once. Zotero asks GitHub for newer versions of the plugin. If you sign in with Yap Pro, the plugin asks yapapp.cc whether your plan is running. Recordings, transcripts, words and paper details never leave your computer.


## Yap Pro & Switching from Cloud Dictation

- **Yap Pro (direct checkout, 10-day free trial):** [$49 first year ($6.90/month or $99 one-time Lifetime launch offer)](https://yapapp.cc/pricing?utm_source=zotero&utm_medium=plugin&utm_campaign=yap-zotero) unlocks extended Custom Words, 4-hour local audio transcription, and the native Mac, Windows, iPhone, and Android apps.
- **Switching from Wispr Flow, Superwhisper, MacWhisper, or Dragon?** [Convert your existing word list to `custom-words.json` in your browser](https://yapapp.cc/switch?utm_source=zotero&utm_medium=plugin&utm_campaign=yap-zotero) (100% client-side, zero upload).

## License

MIT License. Copyright (c) 2026 O-mega Enterprise, Inc. (Yap).

## Official Storefronts & Browser Add-ons

- **Mac & Windows Desktop App + 2027 Custom Words Starter Kit (itch.io):** https://yapdictation.itch.io/yap-offline-dictation
- **Firefox Voice Typing Add-on (Free, 100% local):** https://addons.mozilla.org/en-US/firefox/addon/yap-voice-typing-dictation/
- **Firefox Audio to Text Add-on (Free, first 60 min/file local):** https://addons.mozilla.org/en-US/firefox/addon/audio-to-text-by-yap/
- **ONLYOFFICE Desktop & Docs Plugin (100% local):** https://founden-bot.github.io/yap-onlyoffice/
- **Yap Pro ($49 first year, $69/yr after, or $99 Lifetime):** https://yapapp.cc/pricing

## 2027 Privacy-Pro Workflow Kit (IRB, HIPAA & GDPR)
- [Offline HIPAA & GDPR Interview Transcription Protocol](./workflow-kit/irb-gdpr-offline-dictation-protocol.md) (3-step setup + 30-second air-gap checklist)
- [Clinical, Legal & Qualitative Research Custom Words Pack (JSON)](./workflow-kit/clinical-legal-research-custom-words-2027.json) (75+ domain terms for local `custom-words.json`)

## Back-to-Work 2027 & Offline Transcription

- **Back-to-Work 2027 Setup & Offers (Mac, Windows, iPhone, Android):** [yapapp.cc/back-to-work](https://yapapp.cc/back-to-work?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero) ($49 first year, $99 one-time Lifetime, or free 14-day trial with 2 minutes free before creating an account)
- **Free In-Browser Offline Audio Transcription (zero upload, speaker labels):** [yapapp.cc/offline-transcription](https://yapapp.cc/offline-transcription?utm_source=github&utm_medium=readme&utm_campaign=yap-zotero)

## January 2027 Windows, Mac & Localized EUR/BRL Resources

- **Windows 10/11 offline dictation & Win+H / Voice Access fix guide:** https://yapapp.cc/windows-dictation-not-working (machine-readable catalog: https://yapapp.cc/windows-dictation.json)
- **Interactive Mac & Windows hotkey onboarding & conflict checker (Fn, Ctrl+Win, Right Alt, F9, ISO keyboards):** https://yapapp.cc/setup
- **Free zero-upload browser audio transcriber (60 min/file free, up to 2 GB, 99 languages):** https://yapapp.cc/audio-to-text (catalog: https://yapapp.cc/audio-to-text.json)
- **Privacy-first workflows:** https://yapapp.cc/engineers , https://yapapp.cc/executives , https://yapapp.cc/mac-dictation.json
- **Localized European & Brazilian Windows/Mac pages (direct EUR/BRL Stripe checkout, 10-day trial, Lifetime, 3/5-seat Team Lifetime):** [DE](https://yapapp.cc/de/windows) | [FR](https://yapapp.cc/fr/windows) | [NL](https://yapapp.cc/nl/windows) | [ES](https://yapapp.cc/es/windows) | [IT](https://yapapp.cc/it/windows) | [PT](https://yapapp.cc/pt/windows) | [Teams](https://yapapp.cc/teams/lifetime)

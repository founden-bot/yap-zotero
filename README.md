# Yap Voice Dictation for Zotero (Zotero 7 to 11)

Speech to text for [Zotero](https://www.zotero.org/) notes, on your own computer. Turn a recorded interview or lecture into a note under the paper it belongs to, or speak your reading notes (Windows and Linux). The speech recognition is Whisper and runs on your device: no API key, no account, and no audio is uploaded. Once the speech model is downloaded it works without a network.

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

## License

MIT License. Copyright (c) 2026 O-mega Enterprise, Inc. (Yap).

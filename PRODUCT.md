# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React + TypeScript + Vite, chosen by Claude on the owner's request ("your recommendation"). Reason: the owner's first requirement is that everything can be extended and configured without rewrites, so the app is built around typed configuration and plugin registries (games, moment types, video templates, output formats, publish destinations) behind a data adapter that runs on mock data until the highlight backend is connected. Runs locally; hosting is undecided.

## Users

Counter-Strike players, as a public product, on two sides of one platform:

- Creators: players and editors with long recordings of their own play (full matches, stream VODs) who want the good moments turned into finished videos without editing them by hand.
- Viewers: the community that comes to watch highlights, clips and fragmovies, follow creators and browse by game and by kind of frag.

Games in scope from the start: CS2 and CS 1.6, with room for other Counter-Strike versions ("CS2/CS1.6 etc." in the owner's words). The platform must be designed for future multi-game expansion beyond Counter-Strike.

## Product Purpose

An underground esports media platform for gaming highlights and fragmovies, with an automatic video system behind it. The owner already has a highlight base that finds the moments in long recordings and returns their timestamps; the product wraps that base in an automatic pipeline (cut, compose, render, deliver) and a public community where the results are watched. Success: a player hands over a VOD and gets videos back they would actually post, and viewers come to the platform for the best Counter-Strike frags.

The public homepage (confirmed by the owner) carries: a massive featured fragmovie hero, trending clips, latest uploads, most watched fragmovies, CS2 categories, featured creators and a game selection interface.

## Positioning

Brand stance, in the owner's words: an "edgy, underground esports media platform" whose identity "combine[s] underground Counter-Strike fragmovie culture with modern premium esports branding"; the homepage "should feel like entering an exclusive gaming media community". Market positioning beyond that (against which competitors, for which price) is undecided and not to be invented. Confirmed facts that may carry it later: the input is long VODs (not demo files), the moment detection already exists in the owner's base, and CS 1.6 is a first-class game next to CS2.

## Operating Context

- Input: long video recordings (matches, stream VODs) plus the moment timestamps produced by the owner's highlight base.
- Pipeline the interface must expose: VOD in, moments detected, player approves or rejects each moment, approved moments are cut, composed from a template, rendered, and published automatically.
- Outputs produced automatically from every VOD (confirmed): a vertical 9:16 short per approved moment (TikTok, Reels, YouTube Shorts) and one 16:9 montage per VOD (YouTube), both published automatically to the player's connected accounts. Raw uncomposed clips are not a product output.
- Player control (confirmed): approve or reject only. The system picks the template, cut, text and music; there is no editor and no manual trimming.
- The owner asked to see interface previews first, published as design artifacts; the app itself is not being built yet, and the backend is not wired, so previews run on clearly labeled sample data.
- The first round of review-screen directions (server banners, rarity tiers, pick/ban veto, letterboxed fragmovie) was rejected as dated and too retro ("mega low… old style"); it is kept as an archive only. The media-platform homepage built to the brand brief below is the lead direction, and the review and upload screens are to be redone in the same identity.

## Capabilities and Constraints

- Everything must be extensible and easy to configure: adding a game, a moment type, a video template, an output format or a destination should be a configuration or plugin entry, not a code rewrite.
- Open decisions (record answers here when made): accounts and upload or VOD-link intake, storage, the render backend, which publishing platforms ship first and how scheduling works, whether videos play on the platform itself or link out to the published copies (and where view counts come from), whether moments start kept (drop what you do not want) or undecided (keep or drop each one), whether the interface red should move to the logo's brighter red, which games follow Counter-Strike, pricing, product name, UI languages.
- The repository name "lenqj-clips" is a working name, not a confirmed product name.

## Brand Commitments

Binding brief from the owner for every screen:

- Almost entirely black interface, with a dark red accent.
- Oversized uppercase typography and a strong visual hierarchy.
- Industrial visual elements; subtle noise and grain textures.
- Sharp rectangular video cards; high-contrast cinematic thumbnails.
- Minimal borders and separators.
- Avoid: excessive rounded cards, generic gradients, excessive glassmorphism, typical SaaS dashboard aesthetics.
- Built for future multi-game expansion: games are entries the platform reads, never hard-wired.
- The logo is the anchor ("in jurul logoului asta ne invartim"): the LENQJ wordmark in `brand/lenqj-logo-black-red.svg`, heavy LENQ letters with a red J whose hook runs under the whole word. On the black interface the letters turn light (`brand/lenqj-logo-on-dark.svg`) and the J stays the logo's own red; the logo is never recoloured to the interface's darker red.

## Evidence on Hand

None yet: no real VODs, detected moments, users, testimonials, metrics or partner logos are in the repository. All interface content is synthetic sample data and must stay labeled as such; never present invented player counts, ratings, customers or detection accuracy as real.

## Product Principles

1. Automatic first: the system produces the video; the player steps in only to adjust or approve.
2. Configuration over code: every game, moment type, template, format and destination is data the system reads, so the product grows without rewrites.
3. Every Counter-Strike is first-class: CS 1.6 is not a CS2 afterthought, and the next game plugs in without a rebuild.
4. Honest output: show players what was actually detected and rendered; no inflated claims.

<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep map drawing annotations and live GPS tracking client-side in the survey PWA because they depend on Leaflet state and browser geolocation.
- Keep welcome screens at both the root entry and the existing installed-app entry, and check access only after Start Survey; preserve the installed manifest start URL so existing installations keep working.
- Derive install icons from the complete supplied logo symbol, centered within the maskable safe area, and version icon URLs when replacing them so installed clients can refresh them.
- Keep parcel long-press dimension overlays in the survey PWA's client-side Leaflet layer because they are transient, map-bound interactions.

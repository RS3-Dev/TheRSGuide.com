import { Link } from "react-router"

import { Button } from "@/components/ui/button"

function PrivacyNotice() {
  return (
    <main className="mx-auto min-h-[calc(100svh-4rem)] w-full max-w-[52rem] px-5 py-12 sm:px-8 sm:py-16">
      <article className="text-ui leading-7 text-muted-foreground [&_code]:font-mono [&_code]:text-[.86em] [&_code]:text-foreground [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:text-foreground [&_h3]:mt-5 [&_h3]:mb-1.5 [&_h3]:font-sans [&_h3]:text-ui [&_h3]:font-bold [&_h3]:text-foreground [&_li]:mb-1.5 [&_p+p]:mt-4 [&_strong]:text-foreground [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5">
        <p className="mb-2 text-meta font-bold text-muted-foreground">
          Updated December 26, 2026
        </p>
        <h1 className="mt-0 mb-4 text-4xl text-foreground">Privacy notice</h1>
        <p>
          The RS Guide team runs this site and controls the information
          described here. We collect the minimum information needed to count
          visits and provide the features you choose. We do not sell visitor data, use it for advertising,
          or share it for targeted advertising. We also do not send player
          names, searches, or form values to analytics.
        </p>
        <p>
          Open the gear button on any page to manage{" "}
          <strong>Privacy settings</strong> or contact the team through{" "}
          <strong>Send us a message</strong>.
        </p>

        <h2>Traffic counts</h2>
        <p>
          We use our self-hosted Rybbit service, hosted in the United States, to
          count pageviews and estimate daily visitors and sessions. When{" "}
          <strong>Basic traffic counts</strong> is on, the site sends one
          pageview when it opens and one after each in-site navigation. Each
          event includes only the site ID, hostname, and page path, such as{" "}
          <code>/guides/skill-training</code>.
        </p>
        <p>
          Events do not include player names, searches, form values, URL
          parameters, referrers, screen details, or a browser identifier. We do
          not record clicks or use session replay. Rybbit does not set an
          analytics cookie or save an analytics ID in your browser.
        </p>
        <p>
          As with any web request, the Rybbit server briefly receives your IP
          address and browser user agent. It uses the IP address to estimate
          your country and region, and the user agent to estimate a broad device
          type. Rybbit does not store the raw IP address. Instead, it combines
          the IP address and user agent with a secret salt that changes every
          day to create a daily code. That code groups pageviews into
          approximate daily browser and session counts without linking visits
          across days or identifying a RuneScape player.
        </p>
        <p>
          We process this limited traffic information based on our legitimate
          interest in understanding which guides are useful, how visitors move
          between pages, and whether the site is working effectively. We limit
          what each event contains, rotate the grouping salt every day, avoid
          persistent analytics identifiers, and provide browser and site
          opt-outs to reduce the effect on visitor privacy.
        </p>
        <p>
          Individual pageview events are kept for no longer than 13 months.
          Daily totals may be kept longer so we can compare traffic over time.
        </p>
        <p>
          <strong>Basic traffic counts</strong> is on by default. You can turn
          it off at any time in <strong>Privacy settings</strong>. If your
          browser sends a Global Privacy Control or Do Not Track signal, we
          treat it as an opt-out and do not send analytics pageviews while that
          signal is active.
        </p>

        <h2>What stays in your browser</h2>
        <p>
          When you load a page, our server checks the country code header from
          our network to decide whether stricter privacy defaults apply, and
          does not save it. Stricter defaults apply in the EEA, the UK, and
          whenever your country is unknown.
        </p>
        <p>
          When you save choices in <strong>Privacy settings</strong>, they are
          stored in a cookie (<code>rs-guide-consent</code>) for 180 days. It
          contains no unique browser ID.
        </p>
        <p>
          <strong>Remember my progress</strong> starts off in regions with
          stricter privacy defaults and on elsewhere. When it is on, your
          browser stores:
        </p>
        <ul>
          <li>your last RuneScape player search and manually checked progression</li>
          <li>
            guide checklists and filters (the efficiency guide tracker and its
            player-data toggle, the recurring activities checklist, and the
            quest requirements missing-only toggle)
          </li>
          <li>Leagues randomizer choices</li>
          <li>
            your color theme, homepage background video choice, and guide
            sidebar state (kept in a 7-day <code>sidebar_state</code> cookie)
          </li>
        </ul>
        <p>
          This information stays in your browser. Turning{" "}
          <strong>Remember my progress</strong> off clears these saved items.
        </p>
        <p>
          The Leagues build picker also saves your current draft build in your
          browser&apos;s <code>localStorage</code> so your picks stay intact
          between visits. That draft stays on your device, and you can remove it
          through your browser&apos;s site data settings.
        </p>

        <h2>Services your browser connects to</h2>
        <p>
          Some pages load prices, images, or videos directly from other hosts.
          Because your browser connects to them directly, they receive your IP
          address and browser details, as with any website.
        </p>

        <h3>Grand Exchange prices</h3>
        <p>
          When you open the gear recommendations page without the Ironman-only
          filter, your browser fetches live Grand Exchange prices from{" "}
          <code>prices.runescape.wiki</code> (run by the RuneScape Wiki) and
          daily guide prices from <code>api.weirdgloop.org</code> (run by Weird
          Gloop, which hosts the RuneScape Wiki). Prices stay in page memory for
          5 minutes while you switch combat styles.
        </p>

        <h3>External images</h3>
        <p>
          Some guide icons load directly from <code>runescape.wiki</code>, gear
          item icons on the gear recommendations page load from{" "}
          <code>cdn.featfinder.net</code>, and guide screenshots, map icons, and
          Leagues artwork load from our media host{" "}
          <code>media.thersguide.com</code>.
        </p>

        <h3>Videos</h3>
        <p>
          The homepage can play a background video from Vimeo (
          <code>player.vimeo.com</code>) when <strong>Background video</strong>{" "}
          is turned on. If you have not saved a choice, it defaults off when
          your device asks websites to reduce motion. We use Vimeo&apos;s Do Not
          Track setting. Vimeo still receives the connection information needed
          to deliver the video and may use security cookies. If{" "}
          <strong>Remember my progress</strong> is on, the site saves your
          background video choice in your browser.
        </p>
        <p>
          Guide videos use YouTube&apos;s privacy-enhanced domain (
          <code>www.youtube-nocookie.com</code>). In regions with stricter
          privacy defaults, they wait until you choose{" "}
          <strong>Load video</strong> unless{" "}
          <strong>Remember my progress</strong> is on. Elsewhere, they may load
          when the page opens.
        </p>

        <h2>Features that send data to our server</h2>
        <h3>Player lookups</h3>
        <p>
          When you look up a RuneScape display name, your browser sends that
          name to our server. Our server requests public skill levels from
          RuneScape Hiscores and public quest status from the RuneScape
          Adventurer&apos;s Log (<code>secure.runescape.com</code>), so your
          browser does not connect to RuneScape directly. Our server briefly
          holds recent results in memory to avoid repeat requests and does not
          save them to a database.
        </p>
        <p>
          If <strong>Remember my progress</strong> has saved your last search,
          pages that use player stats look that name up again when they open.
          The same happens when you open a link that includes a player name.
        </p>

        <h3>Shared Leagues builds</h3>
        <p>
          When you choose <strong>Share your picks</strong> in the Leagues build
          picker, your browser sends your build choices (optional build name,
          regions, relics, rejuvenated relic, blessings, and a random request
          ID) and a generated preview image to our server, which forwards them
          to our share service. Anyone with the share link can view the saved
          build and its preview image, so do not put personal information in the
          build name. Shared builds are also counted in aggregate on the Leagues
          pick statistics page.
        </p>

        <h3>Messages and guide reports</h3>
        <p>
          When you use <strong>Send us a message</strong> in{" "}
          <strong>Settings</strong> or <strong>Report an issue</strong> at the
          end of a guide, we receive the text you write, the page you were on,
          and for guide reports, the reason you chose and any page text you had
          selected. We do not attach your name or IP address. Our server holds
          your IP address in memory to limit repeated messages and does not save
          it. Messages and reports are delivered to our team on
          Discord. Guide reports are also kept in our guide editing tools and
          are deleted from there about 90 days after we close them.
        </p>

        <h2>Your rights and contact</h2>
        <p>
          Open the gear button on any page and choose{" "}
          <strong>Privacy settings</strong> to change your choices or object to
          future traffic measurement. To ask a privacy question or exercise
          applicable rights to access, correct, restrict, or delete personal
          information, open <strong>Settings</strong> and choose{" "}
          <strong>Send us a message</strong>. You may also lodge a complaint
          with the data-protection authority where you live or work.
        </p>
        <p>
          Because Rybbit does not store your raw IP address or a persistent
          browser identifier, and the grouping salt changes every day, we cannot
          identify which analytics events belong to you. This means we generally
          cannot retrieve, correct, or delete one visitor&apos;s historical
          events without collecting additional identifying information, which we
          do not do. We can still stop future measurement through the controls
          above and delete analytics data in aggregate.
        </p>

        <Button className="mt-8" variant="outline" asChild>
          <Link to="/">Return home</Link>
        </Button>
      </article>
    </main>
  )
}

export { PrivacyNotice }

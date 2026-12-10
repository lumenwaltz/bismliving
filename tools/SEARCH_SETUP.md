# Switching on the blog search counting (one time, in Cloudflare)

The search box on `/blog/` works without any of this. These steps only switch
on the **counting** of searches (which words families type, and how many
articles each search found; never who searched). Until they are done, the site
quietly keeps nothing.

Do the steps only **after** the search code is on the live site. Take about 10
minutes. Menu names are from Cloudflare's own help pages, checked 2026-12-10:
developers.cloudflare.com/pages/functions/bindings/ ("Go to **Settings** >
**Bindings** > **Add** > **KV namespace**", "Give your binding a name under
**Variable name**", "Redeploy your project for the binding to take effect";
for a secret: "**Settings** > **Variables and Secrets** > **Add**", "Select
**Encrypt** to create your secret") and developers.cloudflare.com/kv/get-started/
("go to the **Workers KV** page", "Select **Create instance**"). If a screen
looks different, Cloudflare has renamed something: stop and ask.

## 1. Create the storage

1. Sign in at dash.cloudflare.com and open the **Workers KV** page (in the left
   menu, under Storage & databases, or type "KV" in the search at the top).
   - Right: a page titled Workers KV, with a **Create instance** button.
   - Wrong: a page about "Workers" scripts or "D1": you are in the wrong place.
2. Click **Create instance**. Name it exactly `bism-search-log`. Click **Create**.
   - Right: `bism-search-log` now appears in the list.
   - Wrong: an error that the name exists: one was made before; use that one.

## 2. Connect it to the website

1. Open **Workers & Pages**, then click the bismliving.com Pages project.
2. Click **Settings**, then **Bindings**, then **Add**, then **KV namespace**.
3. Under **Variable name** type exactly `SEARCH_LOG` (capitals, underscore).
   Under **KV namespace** choose `bism-search-log`. Save.
   - Right: the Bindings list shows `SEARCH_LOG` → `bism-search-log`. If the page
     asks Production or Preview, choose **Production** (Preview is not needed).
   - Wrong: the name reads `search_log`, `SEARCH-LOG` or has a space: delete it
     and add it again; the site only looks for `SEARCH_LOG`.

## 3. Create the reading key (so only you can read the counts)

1. On this computer, in a terminal, make a long random value:
   `openssl rand -hex 32`
   It prints 64 letters and digits. Keep the window open.
2. Save it for the reader: `mkdir -p ~/.config/bism-blog-release`, then
   `nano ~/.config/bism-blog-release/search-read-key`, paste the value, save
   (Ctrl+O, Enter, Ctrl+X), then `chmod 600 ~/.config/bism-blog-release/search-read-key`.
3. In Cloudflare, same Pages project: **Settings** → **Variables and Secrets** →
   **Add**. Name: `SEARCH_READ_KEY`. Value: paste the same value. Select
   **Encrypt**. Choose **Production** if asked. **Save**.
   - Right: `SEARCH_READ_KEY` is listed with its value hidden ("Encrypted" or dots).
   - Wrong: the value shows in plain text: you did not select Encrypt; delete
     it and add it again with Encrypt.
4. Close the terminal window. Do not paste the value anywhere else (not in
   email, chat or a document).

## 4. Redeploy

Cloudflare uses new bindings and secrets only from the next deployment.
Cloudflare's help page only says "Redeploy your project". One way: project →
**Deployments** → on the newest Production deployment, its **⋯** menu →
**Retry deployment** (that label is not on the help page; if you do not see it,
simply wait: the next release or change that goes live redeploys the site).
- Right: a new deployment finishes with "Success".
- Wrong: "Failed": open it, copy the last lines of the log, and ask.

## 5. Check it

1. Open bismliving.com/blog/ in a normal browser window, type a made-up word
   such as `zebra test`, press Enter.
2. In a terminal, in the website folder: `tools/blog-searches.sh 1`
   - Right: a table that lists `zebra test` with 0 found.
   - "The counting storage is not switched on": step 2 or step 4 is missing.
   - "The site answered 404": the key in the file and in Cloudflare differ
     (step 3), or the deployment has not finished.
   - Nothing listed although the box was used: your browser may send "Do Not
     Track" or "Global Privacy Control" (then the site sends nothing, by
     design); try another browser.

## Good to know

- Cloudflare's free plan allows 1,000 stored searches a day; past that, searches
  that day are simply not counted. Each entry deletes itself after 400 days.
- To stop counting: remove the `SEARCH_LOG` binding (step 2) and redeploy. The
  search box keeps working.
- Turning it off or on changes what the privacy page says is kept: that page
  describes the counting as switched on.

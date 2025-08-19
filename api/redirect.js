export default async function handler(req, res) {
    try {
        const { redirectTo, ...query } = req.query;

        if (!redirectTo) {
            return res.status(400).json({ error: "Missing 'redirectTo' parameter" });
        }

        const url = new URL(redirectTo);
        for (const [key, value] of Object.entries(query)) {
            url.searchParams.set(key, value);
        }

        const urlRedirect = url.toString();
        const payload = {
            method: req.method,
            headers: {
                ...req.headers,
                host: url.host,
            },
            body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body,
        };
        console.log(urlRedirect, payload)
        const response = await fetch(urlRedirect, payload);

        res.status(response.status);
        response.headers.forEach((value, key) => {
            if (key.toLowerCase() !== "content-encoding") {
                res.setHeader(key, value);
            }
        });

        const buffer = Buffer.from(await response.arrayBuffer());
        res.send(buffer);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// api/redirect.js
export const config = {
    api: {
        bodyParser: false,
    },
};

async function getRawBody(req) {
    return new Promise((resolve, reject) => {
        let data = [];
        req.on("data", chunk => data.push(chunk));
        req.on("end", () => resolve(Buffer.concat(data)));
        req.on("error", err => reject(err));
    });
}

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

        const rawBody =
            ["GET", "HEAD"].includes(req.method) ? undefined : await getRawBody(req);

        // Copiar headers do request original e filtrar os proibidos
        const headers = { ...req.headers };
        delete headers["host"];
        delete headers["expect"];
        delete headers["connection"];
        delete headers["content-length"]; // será recalculado automaticamente pelo fetch

        const response = await fetch(url.toString(), {
            method: req.method,
            headers,
            body: rawBody,
        });

        res.status(response.status);
        response.headers.forEach((value, key) => {
            if (key.toLowerCase() !== "content-encoding") {
                res.setHeader(key, value);
            }
        });

        const buffer = Buffer.from(await response.arrayBuffer());
        res.send(buffer);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}

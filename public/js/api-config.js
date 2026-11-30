
(() => {
    const estaNoAplicativo = window.location.hostname === "tauri.localhost";

    const API_BASE = estaNoAplicativo
        ? "http://192.168.0.14:3333"
        : "";

    const rotasAPI = [
        "/usuarios",
        "/mailer",
        "/code",
        "/microservices",
        "/instances",
        "/alerts",
        "/lixeira",
        "/finance-individual",
        "/dashboard",
        "/reports"
    ];

    const fetchOriginal = window.fetch.bind(window);

    window.fetch = function (url, options) {
        if (
            typeof url === "string" &&
            url.startsWith("/") &&
            rotasAPI.some(rota =>
                url === rota || url.startsWith(rota + "/")
            )
        ) {
            url = API_BASE + url;
        }

        return fetchOriginal(url, options);
    };

    window.MICROHUB_API_BASE = API_BASE;

    console.log("MicroHub API:", API_BASE || "Proxy do Vite");
})();

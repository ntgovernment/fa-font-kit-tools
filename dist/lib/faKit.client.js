const rootClass = {
    add: (cls = '') => document.documentElement.classList.add(cls),
    remove: (cls = '') => document.documentElement.classList.remove(cls)
};
export function faKit(kitID, opts = {}) {
    rootClass.add('fa-loading');
    const { fallbackBase = new URL('../', import.meta.url).href.replace(/\/$/, ''), fallbackFile = 'all.min.css', debugLevel = 0 } = opts;
    const debugVerbose = debugLevel === 2;
    const s = document.createElement('script');
    s.src = `https://kit.fontawesome.com/${kitID}.js`;
    s.crossOrigin = 'anonymous';
    document.head.appendChild(s);
    /**
     * compatStyles
     *
     * In case we reply on .sr-conly which was perviously supplied by fontawesom 5
     * we will add it in a style tag.
     *
     * We also add a css variable for fontawesome fontname
     */
    const compatStyles = `
  .sr-only {
    border: 0;
    clip: rect(0,0,0,0);
    height: 1px;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    width: 1px;
  }
  :root {
    --fa-family-default: var(--fa-family-classic);
  }
  `;
    const st = document.createElement('style');
    st.setAttribute('type', 'text/css');
    st.textContent = compatStyles;
    document.head.appendChild(st);
    const fallback = () => {
        if (debugVerbose)
            console.log('call fontawesome fallback');
        document.fonts.ready.then(async () => {
            const major = await kitMajor(fallbackBase, kitID);
            if (!major) {
                if (debugVerbose)
                    console.log('Fontawesome fallback kit version not found');
                return;
            }
            document.fonts.load(`1px "Font Awesome ${major} Pro"`)
                .then((results) => {
                if (!results.length)
                    throw new Error('Fontawesome cdn failed');
                if (debugLevel)
                    console.log('Fontawesome cdn loaded');
                rootClass.remove('fa-loading');
                rootClass.add('fa-loaded');
            })
                .catch((err) => {
                if (debugVerbose) {
                    console.error(err);
                    console.log('Load Fontawesome fallback');
                }
                const l = document.createElement('link');
                l.rel = 'stylesheet';
                l.href = `${fallbackBase}/kit-${kitID}/${fallbackFile}`;
                l.onload = () => {
                    if (debugLevel)
                        console.log('Fontawesome fallback loaded');
                    rootClass.remove('fa-loading');
                    rootClass.add('fa-loaded');
                };
                document.head.appendChild(l);
            });
        });
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", fallback);
    }
    else {
        fallback();
    }
}
async function kitMajor(baseFallbackPath, kitID) {
    try {
        const response = await fetch(`${baseFallbackPath}/kit-versions.json`);
        if (!response.ok)
            return;
        const versionRecord = await response.json();
        return Object.keys(versionRecord).find((major) => versionRecord[major]?.includes(kitID));
    }
    catch {
        return;
    }
}
//# sourceMappingURL=faKit.client.js.map
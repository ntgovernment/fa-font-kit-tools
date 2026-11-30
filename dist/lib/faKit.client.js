export function faKit(kitID, baseFallbackPath, fileName = 'all.min.js', debug = false) {
    const s = document.createElement('script');
    s.src = `https://kit.fontawesome.com/${kitID}.js`;
    s.crossOrigin = 'anonymous';
    document.head.appendChild(s);
    /**
     * In case we reply on .sr-conly which was perviously supplied by fontawesom 5
     * we will add it in a style tag.
     */
    const srOnly = `
  .sr-only {
    border: 0;
    clip: rect(0,0,0,0);
    height: 1px;
    margin: -1px;
    overflow: hidden;
    padding: 0;
    position: absolute;
    width: 1px;
  }`;
    const st = document.createElement('style');
    st.setAttribute('type', 'text/css');
    st.textContent = srOnly;
    document.head.appendChild(st);
    const fallback = () => {
        if (debug)
            console.log('call fontawesome fallback');
        document.fonts.ready.then(async () => {
            const major = await kitMajor(baseFallbackPath, kitID);
            if (!major) {
                if (debug)
                    console.log('Fontawesome fallback kit version not found');
                return;
            }
            document.fonts.load(`1px "Font Awesome ${major} Pro"`)
                .then((results) => {
                if (!results.length)
                    throw new Error('Fontawesome cdn failed');
                if (debug)
                    console.log('Fontawesome cdn loaded');
            })
                .catch((err) => {
                if (debug) {
                    console.error(err);
                    console.log('Load Fontawesome fallback');
                }
                const l = document.createElement('link');
                l.rel = 'stylesheet';
                l.href = `${baseFallbackPath}/kit-${kitID}/${fileName}`;
                if (debug)
                    l.onload = () => { console.log('Fontawesome fallback loaded'); };
                document.head.appendChild(l);
                if (debug)
                    console.log('should be in head', l);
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
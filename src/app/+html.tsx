import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

// Web only: root HTML page. Makes the app fill the phone screen like a native app.
// Browsers only allow real fullscreen after a tap, so the script asks on the first touch.
// iPhone Safari has no fullscreen for pages; there "Add to Home Screen" gives the same look.
const goFullscreen = `
document.addEventListener('pointerup', function f() {
  var el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen().catch(function () {});
  document.removeEventListener('pointerup', f);
});`;

export default function Root({ children }: PropsWithChildren) {
    // headNodes/bodyNodes carry Expo's own tags, including the app's JS bundle; leaving them out gives a blank page.
    const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
    return (
        <html lang="en" {...htmlAttributes}>
            <head>
                <meta charSet="utf-8" />
                <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
                <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
                <meta name="mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-capable" content="yes" />
                <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
                <ScrollViewStyleReset />
                <script dangerouslySetInnerHTML={{ __html: goFullscreen }} />
                {headNodes}
            </head>
            <body {...bodyAttributes}>
                {children}
                {bodyNodes}
            </body>
        </html>
    );
}

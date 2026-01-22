import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const targetUrl = searchParams.get('url');

    if (!targetUrl) {
        return new NextResponse('Missing URL parameter', { status: 400 });
    }

    try {
        const response = await fetch(targetUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            },
        });

        let html = await response.text();
        const contentType = response.headers.get('content-type') || 'text/html';

        // 1. Inject <base> tag
        const baseTag = `<base href="${targetUrl}">`;
        if (html.includes('<head>')) {
            html = html.replace('<head>', `<head>${baseTag}`);
        } else if (html.includes('<!DOCTYPE html>')) {
            html = html.replace('<!DOCTYPE html>', `<!DOCTYPE html>${baseTag}`);
        } else {
            html = baseTag + html;
        }

        // 2. Remove internal CSP meta tags that might block our script
        html = html.replace(/<meta\s+http-equiv=["']Content-Security-Policy["'][^>]*>/gi, '');

        // CORS Headers Removal happens on the response we send back to browser
        // But since we are proxying, we create a new response with our own headers
        const newHeaders = new Headers();
        newHeaders.set('Content-Type', contentType);
        // Explicitly allow embedding
        newHeaders.delete('X-Frame-Options');
        newHeaders.delete('Content-Security-Policy');

        return new NextResponse(html, {
            status: response.status,
            headers: newHeaders,
        });

    } catch (error: any) {
        return new NextResponse(`Error fetching url: ${error.message}`, { status: 500 });
    }
}

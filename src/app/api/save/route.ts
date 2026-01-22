import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function POST(request: Request) {
    try {
        const { html, filename } = await request.json();

        if (!html) {
            return NextResponse.json({ error: 'HTML content is required' }, { status: 400 });
        }

        // Define save directory in public folder
        const saveDir = path.join(process.cwd(), 'public', 'saved_versions');

        // Ensure directory exists
        if (!fs.existsSync(saveDir)) {
            fs.mkdirSync(saveDir, { recursive: true });
        }

        // Generate filename if not provided
        const name = filename || `variant-${Date.now()}.html`;
        const filePath = path.join(saveDir, name);

        // Write file
        fs.writeFileSync(filePath, html, 'utf-8');

        return NextResponse.json({
            success: true,
            url: `/saved_versions/${name}`,
            filename: name
        });

    } catch (error) {
        console.error('Error saving file:', error);
        return NextResponse.json({ error: 'Failed to save file' }, { status: 500 });
    }
}

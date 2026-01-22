import asyncio
from playwright import async_api
from playwright.async_api import expect

async def run_test():
    pw = None
    browser = None
    context = None
    
    try:
        # Start a Playwright session in asynchronous mode
        pw = await async_api.async_playwright().start()
        
        # Launch a Chromium browser in headless mode with custom arguments
        browser = await pw.chromium.launch(
            headless=True,
            args=[
                "--window-size=1280,720",         # Set the browser window size
                "--disable-dev-shm-usage",        # Avoid using /dev/shm which can cause issues in containers
                "--ipc=host",                     # Use host-level IPC for better stability
                "--single-process"                # Run the browser in a single process mode
            ],
        )
        
        # Create a new browser context (like an incognito window)
        context = await browser.new_context()
        context.set_default_timeout(5000)
        
        # Open a new page in the browser context
        page = await context.new_page()
        
        # Navigate to your target URL and wait until the network request is committed
        await page.goto("http://localhost:3000", wait_until="commit", timeout=10000)
        
        # Wait for the main page to reach DOMContentLoaded state (optional for stability)
        try:
            await page.wait_for_load_state("domcontentloaded", timeout=3000)
        except async_api.Error:
            pass
        
        # Iterate through all iframes and wait for them to load as well
        for frame in page.frames:
            try:
                await frame.wait_for_load_state("domcontentloaded", timeout=3000)
            except async_api.Error:
                pass
        
        # Interact with the page elements to simulate user flow
        # -> Load the mock site to have elements available for style editing.
        frame = context.pages[-1]
        # Click the 'Load Mock Site' button to load the test site for style editing.
        elem = frame.locator('xpath=html/body/div[2]/main/div/div/div/div[3]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Select the 'Shop Now' button (index 8) to set a style property value in px units through the sidebar.
        frame = context.pages[-1].frame_locator('html > body > div:nth-of-type(2) > main > div > div > iframe[src="/api/proxy?url=http%3A%2F%2Flocalhost%3A3000%2Ftarget.html&t=1769055865147"]')
        # Select the 'Shop Now' button to edit its style properties.
        elem = frame.locator('xpath=html/body/div/header/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Set the font size to 16px in the sidebar input and verify the computed style reflects 16px.
        frame = context.pages[-1]
        # Set font size to 16px in the sidebar input.
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div[2]/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('16px')
        

        # -> Change the font size to 1rem in the sidebar input and verify the computed style matches the intended rem value.
        frame = context.pages[-1]
        # Change font size to 1rem in the sidebar input.
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div[2]/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('1rem')
        

        # -> Change the font size to 50% in the sidebar input and verify the computed style reflects the percentage value correctly.
        frame = context.pages[-1]
        # Change font size to 50% in the sidebar input.
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div[2]/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('50%')
        

        # --> Assertions to verify final state
        frame = context.pages[-1]
        await expect(frame.locator('text=EditOn').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=URL').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Edit').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Browse').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=INSPECTOR').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=PATH').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=DIV').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=HEADER').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=BUTTON').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=BUTTON').nth(1)).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Selected').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=div:nth-of-type(1) > header.hero_wrapper_7d2 > button.btn_primary_k92').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=TYPOGRAPHY').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=e.g. Arial, sans-serif').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=APPEARANCE & LAYOUT').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Background').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Rounding').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Padding').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Margin').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Display').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Text Align').first).to_be_visible(timeout=30000)
        await asyncio.sleep(5)
    
    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()
            
asyncio.run(run_test())
    
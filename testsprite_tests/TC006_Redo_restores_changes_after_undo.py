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
        # -> Click the 'Load Mock Site' button to load the editable mock site for testing style changes.
        frame = context.pages[-1]
        # Click the 'Load Mock Site' button to load the mock site for editing.
        elem = frame.locator('xpath=html/body/div[2]/main/div/div/div/div[3]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Click on the 'Edit' button (index 13) to start editing an element's style.
        frame = context.pages[-1].frame_locator('html > body > div:nth-of-type(2) > main > div > div > iframe[src="/api/proxy?url=http%3A%2F%2Flocalhost%3A3000%2Ftarget.html&t=1769055857094"]')
        # Click the 'Edit' button to start editing an element's style.
        elem = frame.locator('xpath=html/body/div[2]/div[2]/button[2]').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Select an element on the preview to start editing its style.
        frame = context.pages[-1].frame_locator('html > body > div:nth-of-type(2) > main > div > div > iframe[src="/api/proxy?url=http%3A%2F%2Flocalhost%3A3000%2Ftarget.html&t=1769055857094"]')
        # Select the 'Shop Now' button element to edit its style.
        elem = frame.locator('xpath=html/body/div/header/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Change the color of the 'Shop Now' button text to a new color (e.g., from #3b82f6 to #ff0000).
        frame = context.pages[-1]
        # Change the color of the 'Shop Now' button text to red (#ff0000).
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('#ff0000')
        

        # -> Click the 'Undo' button to revert the style change made to the 'Shop Now' button.
        frame = context.pages[-1]
        # Click the 'Undo' button to revert the style change.
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div/div/div[2]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Click the 'Redo' button to reapply the undone style change on the 'Shop Now' button.
        frame = context.pages[-1]
        # Click the 'Redo' button to reapply the undone style change.
        elem = frame.locator('xpath=html/body/div[2]/nav/div/div[3]/div/div/div/div[2]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Click the 'Move' button (index 28) to move the 'Shop Now' button element.
        frame = context.pages[-1].frame_locator('html > body > div:nth-of-type(2) > main > div > div > iframe[src="/api/proxy?url=http%3A%2F%2Flocalhost%3A3000%2Ftarget.html&t=1769055857094"]')
        # Click the 'Move' button to initiate moving the 'Shop Now' button element.
        elem = frame.locator('xpath=html/body/div[2]/div[2]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # --> Assertions to verify final state
        frame = context.pages[-1]
        await expect(frame.locator('text=div:nth-of-type(1) > header.hero_wrapper_7d2 > button.btn_primary_k92').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=div/header/buttonBUTTON`Selected`').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=EditOn').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=URL').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Edit').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Browse').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=INSPECTOR').first).to_be_visible(timeout=30000)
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
    
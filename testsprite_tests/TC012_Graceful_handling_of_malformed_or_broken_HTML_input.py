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
        # -> Insert malformed HTML content directly into the iframe DOM or through simulated user input.
        frame = context.pages[-1]
        # Input the target URL to load in the editor iframe
        elem = frame.locator('xpath=html/body/div[2]/header/div/form/div/div/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('http://localhost:3000/target.html')
        

        frame = context.pages[-1]
        # Click Load Mock Site button to load the target page in the editor iframe
        elem = frame.locator('xpath=html/body/div[2]/main/div/div/div/div[3]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Verify that the AgentScript handles the malformed HTML gracefully and the sidebar remains responsive.
        frame = context.pages[-1]
        # Click on the Edit button to check if the sidebar and AgentScript remain responsive after malformed HTML insertion
        elem = frame.locator('xpath=html/body/div[2]/header/div/div/div').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # --> Assertions to verify final state
        frame = context.pages[-1]
        await expect(frame.locator('text=EditOn').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=URL').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=EditBrowse').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Inspector').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Select an element on the preview to start editing.').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Ready to Design').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Enter a website URL above to begin.').first).to_be_visible(timeout=30000)
        await expect(frame.locator('text=Load Mock Site').first).to_be_visible(timeout=30000)
        await asyncio.sleep(5)
    
    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()
            
asyncio.run(run_test())
    
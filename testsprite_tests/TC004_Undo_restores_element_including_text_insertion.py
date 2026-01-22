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
        # -> Input the URL 'http://localhost:3000/target.html' into the URL input field to load the editable iframe content.
        frame = context.pages[-1]
        # Input the target URL into the URL input field to load the editable iframe content.
        elem = frame.locator('xpath=html/body/div[2]/header/div/form/div/div/div/input').nth(0)
        await page.wait_for_timeout(3000); await elem.fill('http://localhost:3000/target.html')
        

        frame = context.pages[-1]
        # Click the 'Load Mock Site' button to load the target page inside the iframe.
        elem = frame.locator('xpath=html/body/div[2]/main/div/div/div/div[3]/button').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # -> Select an editable element inside the iframe and insert text for testing undo operation.
        frame = context.pages[-1].frame_locator('html > body > div:nth-of-type(2) > main > div > div > iframe[src="/api/proxy?url=http%3A%2F%2Flocalhost%3A3000%2Ftarget.html&t=1769055865348"]')
        # Click the 'Edit' button to enable editing mode for the selected element.
        elem = frame.locator('xpath=html/body/div[2]/div[2]/button[2]').nth(0)
        await page.wait_for_timeout(3000); await elem.click(timeout=5000)
        

        # --> Assertions to verify final state
        frame = context.pages[-1]
        try:
            await expect(frame.locator('text=Undo operation successful').first).to_be_visible(timeout=1000)
        except AssertionError:
            raise AssertionError("Test case failed: Undo operation did not restore elements exactly after text insertion edits, or event listeners were not preserved as required by the test plan.")
        await asyncio.sleep(5)
    
    finally:
        if context:
            await context.close()
        if browser:
            await browser.close()
        if pw:
            await pw.stop()
            
asyncio.run(run_test())
    
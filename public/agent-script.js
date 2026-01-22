/**
 * Personalization Visual Editor Agent
 * Injected into the target website iframe.
 */

(function () {
    if (window.__pe_agent_loaded) return;
    window.__pe_agent_loaded = true;

    // --- State ---
    const state = {
        selectedElement: null,
        generatedSelector: '',
        dragSource: null,
        mode: 'select',
        dragStartParent: null,
        dragStartNextSibling: null,
        interactions: [] // [{ selector, trigger, code }]
    };

    // --- History / Undo Logic ---
    const historyStack = [];
    const HISTORY_LIMIT = 5;

    function recordAction(action) {
        if (historyStack.length >= HISTORY_LIMIT) {
            historyStack.shift();
        }
        historyStack.push(action);
        console.log('Action recorded:', action.type);
    }

    function undo() {
        if (historyStack.length === 0) {
            notifyParent('TOAST', { message: 'Nothing to undo' });
            return;
        }

        const action = historyStack.pop();
        console.log('Undoing:', action.type);

        try {
            if (action.type === 'delete') {
                if (action.parent && action.element) {
                    if (!document.body.contains(action.parent)) {
                        notifyParent('TOAST', { message: 'Undo failed: Parent missing' });
                        return;
                    }
                    if (action.nextSibling && action.parent.contains(action.nextSibling)) {
                        action.parent.insertBefore(action.element, action.nextSibling);
                    } else {
                        action.parent.appendChild(action.element);
                    }
                    selectElement(action.element);
                }
            } else if (action.type === 'move') {
                if (action.oldParent && action.element) {
                    if (!document.body.contains(action.oldParent)) {
                        notifyParent('TOAST', { message: 'Undo failed: Parent missing' });
                        return;
                    }
                    if (action.oldNextSibling && action.oldParent.contains(action.oldNextSibling)) {
                        action.oldParent.insertBefore(action.element, action.oldNextSibling);
                    } else {
                        action.oldParent.appendChild(action.element);
                    }
                    selectElement(action.element);
                }
            } else if (action.type === 'text') {
                if (action.element && document.body.contains(action.element)) {
                    action.element.innerText = action.oldValue;
                    selectElement(action.element);
                }
            } else if (action.type === 'style') {
                if (action.element && document.body.contains(action.element)) {
                    if (action.property && action.oldValue !== undefined) {
                        action.element.style[action.property] = action.oldValue;
                    }
                    updateOverlayPosition(action.element);
                }
            } else if (action.type === 'insert') {
                if (action.element && action.element.parentNode) {
                    action.element.remove();
                    highlight.style.display = 'none';
                    toolbar.classList.remove('visible');
                    state.selectedElement = null;
                }
            } else if (action.type === 'script') {
                // Remove script from registry and re-bind (restore old)
                state.interactions = state.interactions.filter(i =>
                    !(i.selector === action.selector && i.trigger === action.trigger)
                );
                if (action.oldCode) {
                    state.interactions.push({ selector: action.selector, trigger: action.trigger, code: action.oldCode });
                }
                rebindInteractions();
            }
            notifyParent('TOAST', { message: `Undid: ${action.type}` });

        } catch (err) {
            console.error('Undo error:', err);
            notifyParent('TOAST', { message: 'Error performing undo' });
        }
    }

    window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
            e.preventDefault();
            undo();
        }
    });

    function rebindInteractions() {
        state.interactions.forEach(item => {
            const el = document.querySelector(item.selector);
            if (el) {
                if (el._pe_handler) {
                    el.removeEventListener(item.trigger, el._pe_handler);
                }
                const handler = (e) => {
                    if (state.mode !== 'browse') return;
                    // e.preventDefault(); // Don't prevent default always, context dependent
                    try { eval(item.code); } catch (err) { console.error('Script Error:', err); }
                };
                el._pe_handler = handler;
                el.addEventListener(item.trigger, handler);
            }
        });
    }

    // --- Styles Injection ---
    const style = document.createElement('style');
    style.textContent = `
        /* Overlay UI Defaults */
        .pe-overlay-container {
            position: absolute;
            top: 0; left: 0; width: 100%; height: 100%;
            pointer-events: none;
            z-index: 2147483640;
        }
        .pe-highlight-box {
            position: absolute;
            border: 2px solid #6366f1;
            background: rgba(99,102,241,0.1);
            pointer-events: none;
            display: none;
            z-index: 2147483641;
            transition: all 0.1s ease-out;
        }
        /* Toolbar */
        .pe-toolbar {
            position: absolute;
            background: #1e1e24;
            padding: 4px;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0,0,0,0.3);
            display: flex;
            gap: 4px;
            pointer-events: auto;
            margin-top: 8px;
            z-index: 2147483642;
            opacity: 0;
            transform: translateY(10px);
            transition: opacity 0.2s, transform 0.2s;
        }
        .pe-toolbar.visible {
            opacity: 1;
            transform: translateY(0);
        }
        /* Buttons */
        .pe-tool-btn {
            background: #333;
            color: #fff;
            border: none;
            padding: 6px 10px;
            border-radius: 6px;
            cursor: pointer;
            font-size: 12px;
            font-weight: 600;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            display: flex;
            align-items: center;
            gap: 4px;
        }
        .pe-tool-btn:hover { background: #444; }
        .pe-tool-btn.active { background: #6366f1; }
        
        .pe-draggable { cursor: move !important; }
        .pe-dragging { opacity: 0.5; }
        .pe-drop-target-before { border-top: 4px solid #f59e0b !important; }
        .pe-drop-target-after { border-bottom: 4px solid #f59e0b !important; }
        
        [contenteditable="true"] {
            outline: 2px dashed #f59e0b !important;
            cursor: text !important;
        }
    `;
    document.head.appendChild(style);

    // --- Overlay Elements ---
    const overlay = document.createElement('div');
    overlay.className = 'pe-overlay-container';

    const highlight = document.createElement('div');
    highlight.className = 'pe-highlight-box';

    const toolbar = document.createElement('div');
    toolbar.className = 'pe-toolbar';
    toolbar.innerHTML = `
        <button class="pe-tool-btn" data-action="move">Move</button>
        <button class="pe-tool-btn" data-action="text">Edit</button>
        <button class="pe-tool-btn" data-action="insert">Insert</button>
        <button class="pe-tool-btn" data-action="delete" style="color: #ff8787;">Delete</button>
    `;

    overlay.appendChild(highlight);
    overlay.appendChild(toolbar);
    document.body.appendChild(overlay);

    function notifyParent(type, payload) {
        window.parent.postMessage({ type: 'PE_EVENT', subType: type, payload }, '*');
    }

    // --- Selector Logic ---
    function isRandomClass(className) {
        const randomPatterns = [/^css-/, /^sc-/, /^[a-zA-Z0-9]{6,}$/];
        if (/[0-9]/.test(className) && className.length < 10 && className.length > 3) return true;
        return randomPatterns.some(p => p.test(className));
    }

    function generateResilientSelector(element) {
        if (!element) return '';
        if (element.id && document.querySelectorAll(`#${element.id}`).length === 1) return `#${element.id}`;
        const path = [];
        let current = element;
        while (current && current !== document.body && current.nodeName.toLowerCase() !== 'html') {
            let selector = current.nodeName.toLowerCase();
            if (current.classList && current.classList.length > 0) {
                const clean = Array.from(current.classList).filter(c => !isRandomClass(c));
                if (clean.length > 0) selector += '.' + clean.join('.');
            }
            const parent = current.parentElement;
            if (parent) {
                const siblings = Array.from(parent.children).filter(c => c.nodeName === current.nodeName);
                if (siblings.length > 1) {
                    selector += `:nth-of-type(${siblings.indexOf(current) + 1})`;
                }
            }
            path.unshift(selector);
            current = current.parentElement;
        }
        return path.join(' > ');
    }

    // ... (Hierarchy Code - omitting for brevity in thought but including in file)
    function getHierarchy(element) {
        const hierarchy = [];
        let current = element;
        for (let i = 0; i < 5; i++) {
            if (!current || current.tagName === 'BODY' || current.tagName === 'HTML') break;
            hierarchy.unshift({
                tagName: current.tagName.toLowerCase(),
                selector: generateResilientSelector(current)
            });
            current = current.parentElement;
        }
        return hierarchy;
    }

    function getComputedStyleData(el) {
        const s = window.getComputedStyle(el);
        const rgbToHex = (str) => {
            if (!str || str.indexOf('rgb') === -1) return str;
            const [r, g, b] = str.match(/\d+/g).map(Number);
            return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
        };

        return {
            color: rgbToHex(s.color),
            fontSize: s.fontSize,
            fontWeight: s.fontWeight,
            backgroundColor: rgbToHex(s.backgroundColor),
            padding: s.padding,
            margin: s.margin,
            borderRadius: s.borderRadius,
            border: s.border,
            textAlign: s.textAlign,
            fontFamily: s.fontFamily,
            display: s.display
        };
    }

    // --- Interactions ---

    window.addEventListener('click', (e) => {
        if (toolbar.contains(e.target) || e.target.closest('.pe-toolbar')) return;

        if (state.mode === 'select' || state.mode === 'text' || state.mode === 'move') {
            // Edit Mode: Capture everything to prevent default behavior and select element
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            selectElement(e.target);
        } else if (state.mode === 'browse') {
            // Browse Mode: Allow events to propagate (so interactions run)
            // Only intercept links to handle navigation via proxy
            const link = e.target.closest('a');
            if (link && link.href) {
                // If the user meant to click the link, we handle navigation.
                // If they added a custom interaction to the link (e.g. alert), it will still fire 
                // because we are NOT stopping propagation, only preventing default navigation.
                e.preventDefault();
                notifyParent('NAVIGATE', { url: link.href });
            }
        }
    }, true);

    window.addEventListener('message', (e) => {
        const { type, payload } = e.data;
        if (type === 'APPLY_STYLE') {
            if (state.selectedElement) {
                const el = state.selectedElement;
                Object.keys(payload).forEach(key => {
                    const oldVal = el.style[key];
                    const newVal = payload[key];
                    recordAction({
                        type: 'style',
                        element: el,
                        property: key,
                        oldValue: oldVal,
                        newValue: newVal
                    });
                    el.style[key] = newVal;
                });
                updateOverlayPosition(el);
            }
        } else if (type === 'ATTACH_SCRIPT') {
            const { selector, trigger, code } = payload;
            const existing = state.interactions.find(i => i.selector === selector && i.trigger === trigger);

            recordAction({
                type: 'script',
                selector,
                trigger,
                oldCode: existing ? existing.code : null,
                newCode: code
            });

            state.interactions = state.interactions.filter(i => !(i.selector === selector && i.trigger === trigger));
            if (code) {
                state.interactions.push({ selector, trigger, code });
            }
            rebindInteractions();
            // Toast removed

        } else if (type === 'SET_MODE') {
            state.mode = payload.mode;
            if (state.mode === 'browse') {
                highlight.style.display = 'none';
                toolbar.classList.remove('visible');
                document.body.style.cursor = 'default';
                notifyParent('TOAST', { message: 'Browse Mode Active' });
            } else {
                notifyParent('TOAST', { message: 'Edit Mode Active' });
            }
        } else if (type === 'UNDO') {
            undo();
        } else if (type === 'EXECUTE_DELETE') {
            performDelete(state.selectedElement);
        } else if (type === 'EXECUTE_INSERT') {
            performInsert(state.selectedElement, payload);
        } else if (type === 'SELECT_ELEMENT') {
            const el = document.querySelector(payload.selector);
            if (el) selectElement(el);
        } else if (type === 'GET_HTML') {
            const clone = document.documentElement.cloneNode(true);
            const overlays = clone.querySelectorAll('.pe-overlay-container, .pe-highlight-box, .pe-toolbar');
            overlays.forEach(el => el.remove());

            const agentStyles = clone.querySelectorAll('style');
            agentStyles.forEach(style => {
                if (style.textContent.includes('pe-overlay-container')) style.remove();
            });

            const scripts = clone.querySelectorAll('script');
            scripts.forEach(script => {
                if (script.src.includes('agent-script.js') || (script.textContent && script.textContent.includes('__pe_agent_loaded'))) {
                    script.remove();
                }
            });

            const editables = clone.querySelectorAll('[contenteditable]');
            editables.forEach(el => el.removeAttribute('contenteditable'));

            const draggables = clone.querySelectorAll('.pe-draggable, .pe-dragging, .pe-drop-target-before, .pe-drop-target-after');
            draggables.forEach(el => {
                el.classList.remove('pe-draggable', 'pe-dragging', 'pe-drop-target-before', 'pe-drop-target-after');
                el.removeAttribute('draggable');
            });

            // 3. Inject Runtime Script
            if (state.interactions.length > 0) {
                const script = document.createElement('script');
                script.id = 'pe-interactions-runtime';
                script.textContent = `
                    (function() {
                        const interactions = ${JSON.stringify(state.interactions)};
                        document.addEventListener('DOMContentLoaded', () => {
                            interactions.forEach(({selector, trigger, code}) => {
                                const elements = document.querySelectorAll(selector);
                                elements.forEach(el => {
                                    el.addEventListener(trigger, (e) => {
                                        try { eval(code); } catch(err) { console.error('Interaction Error', err); }
                                    });
                                });
                            });
                        });
                    })();
                 `;
                clone.querySelector('body').appendChild(script);
            }

            const doctype = document.doctype ? new XMLSerializer().serializeToString(document.doctype) : '<!DOCTYPE html>';
            const fullHtml = doctype + "\n" + clone.outerHTML;
            notifyParent('HTML_EXPORTED', { html: fullHtml });
        }
    });

    function selectElement(element) {
        if (!element) return;
        state.selectedElement = element;
        state.generatedSelector = generateResilientSelector(element);
        state.mode = 'select';

        updateOverlayPosition(element);
        Array.from(toolbar.children).forEach(b => b.classList.remove('active'));

        // Find all interactions for this element
        const elementInteractions = state.interactions
            .filter(i => i.selector === state.generatedSelector)
            .reduce((acc, curr) => ({ ...acc, [curr.trigger]: curr.code }), {});

        notifyParent('ELEMENT_SELECTED', {
            selector: state.generatedSelector,
            tagName: element.tagName,
            styles: getComputedStyleData(element),
            hierarchy: getHierarchy(element),
            interactions: elementInteractions
        });
    }

    // Removed global mouseover listener that was blocking events
    // document.body.addEventListener('mouseover', ...);

    function updateOverlayPosition(element) {
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const scrollLeft = window.scrollX || document.documentElement.scrollLeft;

        highlight.style.display = 'block';
        highlight.style.width = rect.width + 'px';
        highlight.style.height = rect.height + 'px';
        highlight.style.top = (rect.top + scrollTop) + 'px';
        highlight.style.left = (rect.left + scrollLeft) + 'px';

        toolbar.style.top = (rect.bottom + scrollTop + 6) + 'px';
        toolbar.style.left = (rect.left + scrollLeft) + 'px';
        toolbar.classList.add('visible');
    }

    toolbar.addEventListener('click', (e) => {
        e.stopPropagation();
        const btn = e.target.closest('.pe-tool-btn');
        if (!btn) return;
        Array.from(toolbar.children).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const action = btn.dataset.action;
        if (action === 'move') {
            enableMoveMode(state.selectedElement);
        } else if (action === 'text') {
            enableTextMode(state.selectedElement);
        } else if (action === 'delete') {
            notifyParent('OPEN_MODAL', { modalType: 'delete' });
        } else if (action === 'insert') {
            notifyParent('OPEN_MODAL', { modalType: 'insert' });
        }
    });

    function performInsert(target, { type, content }) {
        if (!target) return;
        let newNode = null;
        if (type === 'text') {
            newNode = document.createElement('p');
            newNode.innerText = content || 'New Text';
        } else if (type === 'image') {
            newNode = document.createElement('img');
            newNode.src = content || 'https://via.placeholder.com/150';
            newNode.style.maxWidth = '100%';
        } else if (type === 'html') {
            const div = document.createElement('div');
            div.innerHTML = content || '<div>New HTML</div>';
            newNode = div.firstElementChild;
        }

        if (newNode) {
            if (target.parentNode) {
                target.parentNode.insertBefore(newNode, target.nextSibling);
                recordAction({
                    type: 'insert',
                    element: newNode,
                    parent: target.parentNode,
                    nextSibling: newNode.nextSibling
                });
                notifyParent('CHANGE_RECORDED', {
                    type: 'Insert',
                    selector: generateResilientSelector(newNode)
                });
                setTimeout(() => selectElement(newNode), 100);
            }
        }
    }

    function performDelete(element) {
        if (!element) return;
        recordAction({
            type: 'delete',
            element: element,
            parent: element.parentElement,
            nextSibling: element.nextSibling
        });
        const selector = state.generatedSelector;
        element.remove();
        highlight.style.display = 'none';
        toolbar.classList.remove('visible');
        state.selectedElement = null;
        notifyParent('CHANGE_RECORDED', { type: 'Delete', selector: selector });
    }

    function enableMoveMode(element) {
        if (!element) return;
        element.draggable = true;
        element.classList.add('pe-draggable');
        state.mode = 'move';
    }

    let dropTarget = null;
    let dropPosition = '';

    document.body.addEventListener('dragstart', (e) => {
        if (!e.target.classList.contains('pe-draggable')) {
            if (state.mode === 'move' && e.target === state.selectedElement) {
                // allowed
            } else {
                return;
            }
        }
        state.dragSource = e.target;
        state.dragStartParent = e.target.parentElement;
        state.dragStartNextSibling = e.target.nextSibling;
        e.target.classList.add('pe-dragging');
        e.dataTransfer.effectAllowed = 'move';
        highlight.style.display = 'none';
        toolbar.classList.remove('visible');
    });

    document.body.addEventListener('dragend', (e) => {
        e.target.classList.remove('pe-dragging');
        e.target.classList.remove('pe-draggable');
        e.target.removeAttribute('draggable');
        if (dropTarget) dropTarget.classList.remove('pe-drop-target-before', 'pe-drop-target-after');
        setTimeout(() => selectElement(e.target), 100);
    });



    document.body.addEventListener('dragover', (e) => {
        if (!state.dragSource) return;
        e.preventDefault();
        e.stopPropagation();
        const target = e.target;
        if (target === state.dragSource || overlay.contains(target)) return;
        if (dropTarget && dropTarget !== target) dropTarget.classList.remove('pe-drop-target-before', 'pe-drop-target-after');
        dropTarget = target;
        const rect = target.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (e.clientY < midY) {
            dropPosition = 'before';
            target.classList.add('pe-drop-target-before');
            target.classList.remove('pe-drop-target-after');
        } else {
            dropPosition = 'after';
            target.classList.add('pe-drop-target-after');
            target.classList.remove('pe-drop-target-before');
        }
    });

    document.body.addEventListener('drop', (e) => {
        if (!state.dragSource) return;
        e.preventDefault();
        e.stopPropagation();
        if (dropTarget && state.dragSource !== dropTarget) {
            recordAction({
                type: 'move',
                element: state.dragSource,
                oldParent: state.dragStartParent,
                oldNextSibling: state.dragStartNextSibling
            });
            if (dropPosition === 'before') {
                dropTarget.parentElement.insertBefore(state.dragSource, dropTarget);
            } else {
                dropTarget.parentElement.insertBefore(state.dragSource, dropTarget.nextSibling);
            }
            notifyParent('CHANGE_RECORDED', {
                type: 'Move',
                selector: generateResilientSelector(state.dragSource)
            });
        }
        if (dropTarget) dropTarget.classList.remove('pe-drop-target-before', 'pe-drop-target-after');
        dropTarget = null;
        state.dragSource = null;
    });

    function enableTextMode(element) {
        if (!element) return;
        state.mode = 'text';
        const originalText = element.innerText;
        element.contentEditable = true;
        element.focus();
        const onBlur = () => {
            element.contentEditable = false;
            if (element.innerText !== originalText) {
                recordAction({
                    type: 'text',
                    element: element,
                    oldValue: originalText,
                    newValue: element.innerText
                });
                notifyParent('CHANGE_RECORDED', {
                    type: 'Text Edit',
                    selector: state.generatedSelector,
                    value: element.innerText.substring(0, 30) + '...'
                });
            }
            selectElement(element);
        };
        element.addEventListener('blur', onBlur, { once: true });
    }
})();

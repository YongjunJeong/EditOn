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
        dragStartNextSibling: null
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
                    // Safety: Ensure parent is still valid
                    if (!document.body.contains(action.parent)) {
                        console.warn('Undo failed: Parent element no longer exists in DOM');
                        notifyParent('TOAST', { message: 'Undo failed: Parent missing' });
                        return;
                    }

                    // Safety: Ensure nextSibling is still valid if provided
                    if (action.nextSibling && action.parent.contains(action.nextSibling)) {
                        action.parent.insertBefore(action.element, action.nextSibling);
                    } else {
                        // Fallback: append to end if sibling is gone
                        action.parent.appendChild(action.element);
                    }
                    selectElement(action.element);
                }
            } else if (action.type === 'move') {
                if (action.oldParent && action.element) {
                    if (!document.body.contains(action.oldParent)) {
                        console.warn('Undo failed: Old parent no longer exists');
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
            }
            notifyParent('TOAST', { message: `Undid: ${action.type}` });

        } catch (err) {
            console.error('Undo CRITICAL ERROR:', err);
            notifyParent('TOAST', { message: 'Error performing undo' });
        }
    }

    window.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
            e.preventDefault();
            undo();
        }
    });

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

    function getHierarchy(element) {
        const hierarchy = [];
        let current = element;
        // Traverse up to 5 levels or Body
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

        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        if (state.mode === 'browse') {
            const link = e.target.closest('a');
            if (link && link.href) {
                notifyParent('NAVIGATE', { url: link.href });
            }
            return;
        }
        selectElement(e.target);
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
        } else if (type === 'SET_MODE') {
            state.mode = payload.mode;
            if (state.mode === 'browse') {
                highlight.style.display = 'none';
                toolbar.classList.remove('visible');
                document.body.style.cursor = 'default';
                notifyParent('TOAST', { message: 'Browse Mode Active: Click links to navigate.' });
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
            // Select by selector
            const el = document.querySelector(payload.selector);
            if (el) selectElement(el);
        } else if (type === 'GET_HTML') {
            // 1. Clone the entire document
            const clone = document.documentElement.cloneNode(true);

            // 2. Clean up Agent artifacts from the clone
            const overlays = clone.querySelectorAll('.pe-overlay-container, .pe-highlight-box, .pe-toolbar');
            overlays.forEach(el => el.remove());

            const agentStyles = clone.querySelectorAll('style');
            agentStyles.forEach(style => {
                if (style.textContent.includes('pe-overlay-container')) style.remove();
            });

            // Remove the agent script itself checking strict src match or partial
            const scripts = clone.querySelectorAll('script');
            scripts.forEach(script => {
                if (script.src.includes('agent-script.js') || (script.textContent && script.textContent.includes('__pe_agent_loaded'))) {
                    script.remove();
                }
            });

            // Remove editable attributes and internal classes
            const editables = clone.querySelectorAll('[contenteditable]');
            editables.forEach(el => el.removeAttribute('contenteditable'));

            const draggables = clone.querySelectorAll('.pe-draggable, .pe-dragging, .pe-drop-target-before, .pe-drop-target-after');
            draggables.forEach(el => {
                el.classList.remove('pe-draggable', 'pe-dragging', 'pe-drop-target-before', 'pe-drop-target-after');
                el.removeAttribute('draggable');
            });

            // 3. Send back the clean HTML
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

        notifyParent('ELEMENT_SELECTED', {
            selector: state.generatedSelector,
            tagName: element.tagName,
            styles: getComputedStyleData(element),
            hierarchy: getHierarchy(element)
        });
    }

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

    // Toolkit Actions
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
            // Request Modal via Parent
            notifyParent('OPEN_MODAL', { modalType: 'delete' });
        } else if (action === 'insert') {
            // Request Modal via Parent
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

        if (dropTarget) {
            dropTarget.classList.remove('pe-drop-target-before', 'pe-drop-target-after');
        }
        setTimeout(() => selectElement(e.target), 100);
    });

    document.body.addEventListener('mouseover', (e) => {
        if (overlay.contains(e.target)) return;
        e.stopPropagation();
    }, true);

    document.body.addEventListener('dragover', (e) => {
        if (!state.dragSource) return;
        e.preventDefault();
        e.stopPropagation();

        const target = e.target;
        if (target === state.dragSource || overlay.contains(target)) return;

        if (dropTarget && dropTarget !== target) {
            dropTarget.classList.remove('pe-drop-target-before', 'pe-drop-target-after');
        }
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

'use client';
import {
    AppShell,
    Burger,
    Group,
    Text,
    TextInput,
    Button,
    SegmentedControl,
    ColorInput,
    Stack,
    Title,
    Paper,
    Badge,
    Kbd,
    Loader,
    Box,
    ActionIcon,
    Tooltip,
    Modal,
    Textarea,
    Breadcrumbs,
    Accordion,
    ScrollArea,
    Select
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import {
    IconDeviceDesktop,
    IconDeviceTablet,
    IconDeviceMobile,
    IconArrowRight,
    IconWand,
    IconRefresh,
    IconCheck,
    IconClick,
    IconArrowBackUp,
    IconAlignLeft,
    IconAlignCenter,
    IconAlignRight,
    IconDeviceFloppy,
    IconTypography,
    IconPalette
} from '@tabler/icons-react';
import { useState, useRef, useEffect } from 'react';
import axios from 'axios';

// Type definition for selected element data
interface SelectedElement {
    selector: string;
    tagName: string;
    styles: Record<string, any>;
    hierarchy?: Array<{ tagName: string; selector: string }>;
    interactions?: Record<string, string>;
}

export default function VisualEditor() {
    const [opened, { toggle, open }] = useDisclosure(true);
    const [device, setDevice] = useState('desktop');
    const [url, setUrl] = useState('http://localhost:3000/target.html');
    const [iframeUrl, setIframeUrl] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // Editor State
    const [selectedElement, setSelectedElement] = useState<SelectedElement | null>(null);
    const [mode, setMode] = useState<'edit' | 'browse'>('edit');
    const [currentTrigger, setCurrentTrigger] = useState<string>('click');

    // Modals
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [insertModalOpen, setInsertModalOpen] = useState(false);
    const [insertType, setInsertType] = useState('text');
    const [insertContent, setInsertContent] = useState('');

    // Load URL
    const loadUrl = (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!url) return;
        setIsLoading(true);
        // Add timestamp to prevent caching if reloaded
        const ts = Date.now();
        setIframeUrl(`/api/proxy?url=${encodeURIComponent(url)}&t=${ts}`);
    };

    const handleIframeLoad = () => {
        setIsLoading(false);
        const doc = iframeRef.current?.contentDocument;
        if (doc) {
            // Inject script logic using absolute path to ensure it loads despite <base> tag
            const script = doc.createElement('script');
            script.src = `${window.location.origin}/agent-script.js`;
            doc.body.appendChild(script);
            console.log('Agent injected into iframe from:', script.src);

            // Resync mode after navigation/reload
            if (mode === 'browse') {
                setTimeout(() => {
                    iframeRef.current?.contentWindow?.postMessage({
                        type: 'SET_MODE',
                        payload: { mode: 'browse' }
                    }, '*');
                }, 200);
            }
        }
    };

    const triggerUndo = () => {
        iframeRef.current?.contentWindow?.postMessage({ type: 'UNDO' }, '*');
    };

    const handleSave = () => {
        setIsSaving(true);
        // Request HTML from agent
        iframeRef.current?.contentWindow?.postMessage({ type: 'GET_HTML' }, '*');
    };

    const saveToBackend = async (htmlContent: string) => {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            const res = await axios.post('/api/save', {
                html: htmlContent,
                filename: `variant-${timestamp}.html`
            });

            if (res.data.success) {
                notifications.show({
                    title: 'Version Published!',
                    message: (
                        <Group mt="xs">
                            <Text size="xs">Saved as {res.data.filename}</Text>
                            <Button
                                size="xs"
                                variant="light"
                                color="teal"
                                component="a"
                                href={res.data.url}
                                target="_blank"
                            >
                                Open Page
                            </Button>
                        </Group>
                    ),
                    icon: <IconCheck size={16} />,
                    color: 'teal',
                    autoClose: 8000
                });
            }
        } catch (error) {
            console.error(error);
            notifications.show({
                title: 'Save Failed',
                message: 'Could not save the version.',
                color: 'red'
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Modal Handlers
    const confirmDelete = () => {
        iframeRef.current?.contentWindow?.postMessage({ type: 'EXECUTE_DELETE' }, '*');
        setDeleteModalOpen(false);
    };

    const confirmInsert = () => {
        iframeRef.current?.contentWindow?.postMessage({
            type: 'EXECUTE_INSERT',
            payload: { type: insertType, content: insertContent }
        }, '*');
        setInsertContent('');
        setInsertModalOpen(false);
    };

    // Listen for messages from Agent
    useEffect(() => {
        const handler = (e: MessageEvent) => {
            if (e.data?.type === 'PE_EVENT') {
                const { subType, payload } = e.data;

                if (subType === 'ELEMENT_SELECTED') {
                    setSelectedElement(payload);
                    open(); // Ensure sidebar opens
                    setMode('edit');
                }
                else if (subType === 'OPEN_MODAL') {
                    if (payload.modalType === 'delete') {
                        setDeleteModalOpen(true);
                    } else if (payload.modalType === 'insert') {
                        setInsertType('text');
                        setInsertContent('');
                        setInsertModalOpen(true);
                    }
                }
                else if (subType === 'MODE_CHANGED') {
                    if (payload.mode === 'style') {
                        open();
                        setMode('edit');
                        notifications.show({
                            title: 'Style Editor Activated',
                            message: 'Customize the element in the sidebar.',
                            color: 'blue'
                        });
                    }
                }
                else if (subType === 'CHANGE_RECORDED') {
                    notifications.show({
                        title: payload.type,
                        message: `Applied to ${payload.selector.slice(0, 20)}...`,
                        icon: <IconCheck size={16} />,
                        color: 'green'
                    });
                }
                else if (subType === 'TOAST') {
                    notifications.show({
                        message: payload.message,
                        color: 'orange'
                    });
                }
                else if (subType === 'NAVIGATE') {
                    // Handle navigation request from Browse Mode
                    const newUrl = payload.url;
                    setUrl(newUrl);

                    setIsLoading(true);
                    setTimeout(() => {
                        const ts = Date.now();
                        setIframeUrl(`/api/proxy?url=${encodeURIComponent(newUrl)}&t=${ts}`);
                    }, 50);
                }
                else if (subType === 'HTML_EXPORTED') {
                    saveToBackend(payload.html);
                }
            }
        };
        window.addEventListener('message', handler);
        return () => window.removeEventListener('message', handler);
    }, [open]);

    // Apply Styles
    const updateStyle = (key: string, value: string) => {
        if (!selectedElement) return;

        // Update iframe
        iframeRef.current?.contentWindow?.postMessage({
            type: 'APPLY_STYLE',
            payload: { [key]: value }
        }, '*');

        // Update local state for controlled inputs
        setSelectedElement(prev => prev ? ({
            ...prev,
            styles: { ...prev.styles, [key]: value }
        }) : null);
    };

    return (
        <>
            <AppShell
                header={{ height: 60 }}
                navbar={{
                    width: 320,
                    breakpoint: 'sm',
                    collapsed: { mobile: !opened, desktop: !opened },
                }}
                padding="0"
            >
                <AppShell.Header p="xs" style={{ background: '#141517', borderBottom: '1px solid #2C2E33' }}>
                    <Group justify="space-between" align="center" style={{ height: '100%' }}>
                        <Group>
                            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
                            <Group gap={8} mr={16} onClick={() => window.location.reload()} style={{ cursor: 'pointer' }}>
                                <IconWand size={24} color="#6366f1" />
                                <Text fw={800} size="lg" variant="gradient" gradient={{ from: 'indigo', to: 'cyan', deg: 45 }}>
                                    EditOn
                                </Text>
                            </Group>

                            <Tooltip label="Undo (Cmd+Z)">
                                <ActionIcon variant="light" color="gray" onClick={triggerUndo}>
                                    <IconArrowBackUp size={18} />
                                </ActionIcon>
                            </Tooltip>

                            <Button
                                leftSection={<IconDeviceFloppy size={16} />}
                                size="xs"
                                variant="filled"
                                color="indigo"
                                loading={isSaving}
                                onClick={handleSave}
                            >
                                Publish
                            </Button>
                        </Group>

                        {/* URL Input */}
                        <form onSubmit={loadUrl} style={{ flex: 1, maxWidth: 500, margin: '0 20px' }}>
                            <Group gap={6}>
                                <TextInput
                                    flex={1}
                                    size="xs"
                                    placeholder="https://example.com"
                                    value={url}
                                    onChange={(e) => setUrl(e.target.value)}
                                    leftSection={<Text size="xs" c="dimmed">URL</Text>}
                                    rightSection={
                                        <IconArrowRight size={14} style={{ cursor: 'pointer' }} onClick={() => loadUrl()} />
                                    }
                                />
                            </Group>
                        </form>

                        <Group>
                            <SegmentedControl
                                size="xs"
                                value={mode}
                                onChange={(val) => {
                                    const newMode = val as 'edit' | 'browse';
                                    setMode(newMode);
                                    if (newMode === 'browse') {
                                        iframeRef.current?.contentWindow?.postMessage({ type: 'SET_MODE', payload: { mode: 'browse' } }, '*');
                                    } else {
                                        iframeRef.current?.contentWindow?.postMessage({ type: 'SET_MODE', payload: { mode: 'select' } }, '*');
                                        if (!opened) toggle();
                                    }
                                }}
                                data={[
                                    { value: 'edit', label: 'Edit' },
                                    { value: 'browse', label: 'Browse' },
                                ]}
                            />

                            <SegmentedControl
                                size="xs"
                                value={device}
                                onChange={setDevice}
                                data={[
                                    { value: 'desktop', label: <IconDeviceDesktop size={16} /> },
                                    { value: 'tablet', label: <IconDeviceTablet size={16} /> },
                                    { value: 'mobile', label: <IconDeviceMobile size={16} /> },
                                ]}
                            />
                        </Group>
                    </Group>
                </AppShell.Header>

                <AppShell.Navbar p={0} style={{ background: '#1A1B1E', borderRight: '1px solid #2C2E33' }}>
                    <ScrollArea h="100%" type="scroll">
                        <Stack p="md" gap="md">
                            <Text size="xs" fw={700} c="dimmed" tt="uppercase">Inspector</Text>

                            {selectedElement ? (
                                <>
                                    {/* Hierarchy / Breadcrumbs */}
                                    <Box>
                                        <Text size="xs" fw={700} c="dimmed" mb={4} tt="uppercase">Path</Text>
                                        <Breadcrumbs separator="/" separatorMargin="xs" style={{ flexWrap: 'wrap' }}>
                                            {selectedElement.hierarchy?.map((item, index) => (
                                                <Badge
                                                    key={index}
                                                    size="xs"
                                                    variant={index === (selectedElement.hierarchy?.length || 0) - 1 ? "filled" : "outline"}
                                                    color="gray"
                                                    style={{ cursor: 'pointer', textTransform: 'lowercase' }}
                                                    onClick={() => {
                                                        iframeRef.current?.contentWindow?.postMessage({
                                                            type: 'SELECT_ELEMENT',
                                                            payload: { selector: item.selector }
                                                        }, '*');
                                                    }}
                                                >
                                                    {item.tagName}
                                                </Badge>
                                            ))}
                                        </Breadcrumbs>
                                    </Box>

                                    {/* Selector Info */}
                                    <Paper p="sm" withBorder bg="dark.8" radius="md">
                                        <Group justify="space-between" mb={4}>
                                            <Badge size="xs" variant="light" color="blue">{selectedElement.tagName}</Badge>
                                            <Kbd size="xs">Selected</Kbd>
                                        </Group>
                                        <Text ff="monospace" size="xs" c="dimmed" style={{ wordBreak: 'break-all', lineHeight: 1.4 }}>
                                            {selectedElement.selector}
                                        </Text>
                                    </Paper>

                                    <Accordion multiple defaultValue={['typography', 'appearance', 'interactions']} variant="separated" radius="md" styles={{ item: { backgroundColor: '#25262B', border: '1px solid #373A40' }, control: { color: '#C1C2C5' }, content: { padding: 10 } }}>
                                        <Accordion.Item value="typography">
                                            <Accordion.Control icon={<IconTypography size={16} />}>Typography</Accordion.Control>
                                            <Accordion.Panel>
                                                <Stack gap="xs">
                                                    <Group grow>
                                                        <ColorInput
                                                            size="xs"
                                                            placeholder="Color"
                                                            value={selectedElement.styles?.color}
                                                            onChange={(c) => updateStyle('color', c)}
                                                            leftSection={<IconWand size={12} />}
                                                        />
                                                        <TextInput
                                                            size="xs"
                                                            placeholder="Size"
                                                            value={selectedElement.styles?.fontSize}
                                                            onChange={(e) => updateStyle('fontSize', e.target.value)}
                                                        />
                                                    </Group>
                                                    <TextInput
                                                        size="xs"
                                                        placeholder="Font Family"
                                                        value={selectedElement.styles?.fontFamily}
                                                        onChange={(e) => updateStyle('fontFamily', e.target.value)}
                                                        description="Arial, sans-serif"
                                                    />
                                                </Stack>
                                            </Accordion.Panel>
                                        </Accordion.Item>

                                        <Accordion.Item value="appearance">
                                            <Accordion.Control icon={<IconPalette size={16} />}>Appearance</Accordion.Control>
                                            <Accordion.Panel>
                                                <Stack gap="xs">
                                                    <ColorInput
                                                        size="xs"
                                                        label="Background"
                                                        value={selectedElement.styles?.backgroundColor}
                                                        onChange={(c) => updateStyle('backgroundColor', c)}
                                                    />
                                                    <Group grow>
                                                        <TextInput
                                                            size="xs"
                                                            label="Rounding"
                                                            value={selectedElement.styles?.borderRadius}
                                                            onChange={(e) => updateStyle('borderRadius', e.target.value)}
                                                        />
                                                        <TextInput
                                                            size="xs"
                                                            label="Padding"
                                                            value={selectedElement.styles?.padding}
                                                            onChange={(e) => updateStyle('padding', e.target.value)}
                                                        />
                                                    </Group>
                                                    <Group grow>
                                                        <TextInput
                                                            size="xs"
                                                            label="Margin"
                                                            value={selectedElement.styles?.margin}
                                                            onChange={(e) => updateStyle('margin', e.target.value)}
                                                        />
                                                        <TextInput
                                                            size="xs"
                                                            label="Display"
                                                            value={selectedElement.styles?.display}
                                                            onChange={(e) => updateStyle('display', e.target.value)}
                                                        />
                                                    </Group>

                                                    <Text size="xs" mt={4}>Text Align</Text>
                                                    <SegmentedControl
                                                        size="xs"
                                                        value={selectedElement.styles?.textAlign || 'left'}
                                                        onChange={(val) => updateStyle('textAlign', val)}
                                                        data={[
                                                            { value: 'left', label: <IconAlignLeft size={14} /> },
                                                            { value: 'center', label: <IconAlignCenter size={14} /> },
                                                            { value: 'right', label: <IconAlignRight size={14} /> }
                                                        ]}
                                                        fullWidth
                                                    />
                                                </Stack>
                                            </Accordion.Panel>
                                        </Accordion.Item>

                                        <Accordion.Item value="interactions">
                                            <Accordion.Control icon={<IconClick size={16} />}>Interactions</Accordion.Control>
                                            <Accordion.Panel>
                                                <Stack gap="xs">
                                                    <Text size="xs" c="dimmed">Inject JavaScript action.</Text>
                                                    <Select
                                                        size="xs"
                                                        value={currentTrigger}
                                                        onChange={(val) => setCurrentTrigger(val || 'click')}
                                                        allowDeselect={false}
                                                        data={[
                                                            { value: 'click', label: 'Click' },
                                                            { value: 'mouseover', label: 'Mouse Over' },
                                                            { value: 'mouseout', label: 'Mouse Out' },
                                                            { value: 'mousedown', label: 'Mouse Down' },
                                                            { value: 'mouseup', label: 'Mouse Up' },
                                                            { value: 'change', label: 'Change (Input)' },
                                                            { value: 'submit', label: 'Submit (Form)' },
                                                            { value: 'focus', label: 'Focus' },
                                                            { value: 'blur', label: 'Blur' }
                                                        ]}
                                                    />
                                                    <Textarea
                                                        size="xs"
                                                        placeholder={`console.log('${currentTrigger} event');`}
                                                        minRows={3}
                                                        description={`Run JS on ${currentTrigger}`}
                                                        value={selectedElement.interactions?.[currentTrigger] || ''}
                                                        onChange={(e) => {
                                                            const newCode = e.target.value;
                                                            // Optimistic update
                                                            setSelectedElement(prev => prev ? {
                                                                ...prev,
                                                                interactions: { ...prev.interactions, [currentTrigger]: newCode }
                                                            } : null);

                                                            iframeRef.current?.contentWindow?.postMessage({
                                                                type: 'ATTACH_SCRIPT',
                                                                payload: {
                                                                    selector: selectedElement.selector,
                                                                    trigger: currentTrigger,
                                                                    code: newCode
                                                                }
                                                            }, '*');
                                                        }}
                                                    />
                                                </Stack>
                                            </Accordion.Panel>
                                        </Accordion.Item>
                                    </Accordion>
                                </>
                            ) : (
                                <Stack align="center" mt={60} c="dimmed">
                                    <IconClick size={40} style={{ opacity: 0.5 }} />
                                    <Text size="sm" ta="center">
                                        Select an element on the <br /> preview to start editing.
                                    </Text>
                                </Stack>
                            )}
                        </Stack>
                    </ScrollArea>
                </AppShell.Navbar>

                <AppShell.Main style={{ background: '#101113', height: 'calc(100vh - 60px)', position: 'relative', overflow: 'hidden' }}>
                    {/* ... (Main Content) ... */}
                    {/* Loading Overlay */}
                    {isLoading && (
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', zIndex: 10, display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 10 }}>
                            <Loader color="indigo" type="bars" />
                            <Text size="sm" c="white">Loading Target Site...</Text>
                        </div>
                    )}

                    {/* Device Frame */}
                    <div style={{
                        height: '100%',
                        width: '100%',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        perspective: '1000px',
                        padding: 20
                    }}>
                        <div
                            style={{
                                width: device === 'mobile' ? 375 : device === 'tablet' ? 768 : '100%',
                                height: device === 'mobile' ? 667 : device === 'tablet' ? 1024 : '100%',
                                maxHeight: '100%',
                                transition: 'all 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)',
                                background: 'white',
                                border: device !== 'desktop' ? '12px solid #2C2E33' : 'none',
                                borderRadius: device !== 'desktop' ? 24 : 8,
                                overflow: 'hidden',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                                position: 'relative'
                            }}
                        >
                            {iframeUrl ? (
                                <iframe
                                    ref={iframeRef}
                                    src={iframeUrl}
                                    style={{ width: '100%', height: '100%', border: 'none', background: 'white' }}
                                    onLoad={handleIframeLoad}
                                    sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-presentation allow-modals"
                                />
                            ) : (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', color: '#5C5F66', gap: 16 }}>
                                    <div style={{ background: '#25262B', padding: 20, borderRadius: '50%' }}>
                                        <IconWand size={32} color="#6366f1" />
                                    </div>
                                    <Stack gap={0} align="center">
                                        <Text size="lg" fw={600}>Ready to Design</Text>
                                        <Text size="sm" c="dimmed">Enter a website URL above to begin.</Text>
                                    </Stack>
                                    <Group>
                                        <Button variant="light" color="gray" size="xs" onClick={() => {
                                            setUrl('http://localhost:3000/target.html');
                                            setTimeout(() => loadUrl(), 100);
                                        }}>
                                            Load Mock Site
                                        </Button>
                                    </Group>
                                </div>
                            )}
                        </div>
                    </div>
                </AppShell.Main>
            </AppShell>

            {/* DELETE MODAL */}
            <Modal opened={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Delete Element" centered>
                <Text size="sm">Are you sure you want to delete this element?</Text>
                <Group justify="flex-end" mt="md">
                    <Button variant="default" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
                    <Button color="red" onClick={confirmDelete}>Delete</Button>
                </Group>
            </Modal>

            {/* INSERT MODAL */}
            <Modal opened={insertModalOpen} onClose={() => setInsertModalOpen(false)} title="Insert Element" centered>
                <Stack>
                    <SegmentedControl
                        value={insertType}
                        onChange={setInsertType}
                        data={[
                            { label: 'Text', value: 'text' },
                            { label: 'Image', value: 'image' },
                            { label: 'HTML', value: 'html' }
                        ]}
                    />

                    {insertType === 'text' && (
                        <Textarea
                            label="Content"
                            placeholder="Enter text..."
                            value={insertContent}
                            onChange={(e) => setInsertContent(e.target.value)}
                            minRows={3}
                        />
                    )}
                    {insertType === 'image' && (
                        <TextInput
                            label="Image URL"
                            placeholder="https://..."
                            value={insertContent}
                            onChange={(e) => setInsertContent(e.target.value)}
                        />
                    )}
                    {insertType === 'html' && (
                        <Textarea
                            label="HTML Code"
                            placeholder="<div>...</div>"
                            value={insertContent}
                            onChange={(e) => setInsertContent(e.target.value)}
                            minRows={4}
                            ff="monospace"
                        />
                    )}

                    <Group justify="flex-end" mt="md">
                        <Button variant="default" onClick={() => setInsertModalOpen(false)}>Cancel</Button>
                        <Button color="indigo" onClick={confirmInsert}>Insert</Button>
                    </Group>
                </Stack>
            </Modal>
        </>
    );
}

'use client';
import { AppShell, Button, Group, Loader, Stack, Text } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconWand } from '@tabler/icons-react';
import { useState, useRef, useEffect } from 'react';
import axios from 'axios';

import { SelectedElement } from './types';
import { EditorTopBar } from './components/EditorTopBar';
import { EditorSidebar } from './components/EditorSidebar';
import { EditorModals } from './components/EditorModals';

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
        const ts = Date.now();
        setIframeUrl(`/api/proxy?url=${encodeURIComponent(url)}&t=${ts}`);
    };

    const handleIframeLoad = () => {
        setIsLoading(false);
        const doc = iframeRef.current?.contentDocument;
        if (doc) {
            const script = doc.createElement('script');
            script.src = `${window.location.origin}/agent-script.js`;
            doc.body.appendChild(script);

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
                            <Button size="xs" variant="light" color="teal" component="a" href={res.data.url} target="_blank">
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
                    open();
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
                    setUrl(payload.url);
                    setIsLoading(true);
                    setTimeout(() => {
                        const ts = Date.now();
                        setIframeUrl(`/api/proxy?url=${encodeURIComponent(payload.url)}&t=${ts}`);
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

        iframeRef.current?.contentWindow?.postMessage({
            type: 'APPLY_STYLE',
            payload: { [key]: value }
        }, '*');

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
                <EditorTopBar
                    opened={opened}
                    toggle={toggle}
                    triggerUndo={triggerUndo}
                    handleSave={handleSave}
                    isSaving={isSaving}
                    url={url}
                    setUrl={setUrl}
                    loadUrl={loadUrl}
                    mode={mode}
                    setMode={setMode}
                    device={device}
                    setDevice={setDevice}
                    iframeRef={iframeRef}
                />

                <EditorSidebar
                    selectedElement={selectedElement}
                    setSelectedElement={setSelectedElement}
                    updateStyle={updateStyle}
                    currentTrigger={currentTrigger}
                    setCurrentTrigger={setCurrentTrigger}
                    iframeRef={iframeRef}
                />

                <AppShell.Main style={{ background: '#101113', height: 'calc(100vh - 60px)', position: 'relative', overflow: 'hidden' }}>
                    {isLoading && (
                        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.7)', zIndex: 10, display: 'flex', justifyContent: 'center', alignItems: 'center', flexDirection: 'column', gap: 10 }}>
                            <Loader color="indigo" type="bars" />
                            <Text size="sm" c="white">Loading Target Site...</Text>
                        </div>
                    )}

                    <div style={{ height: '100%', width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', perspective: '1000px', padding: 20 }}>
                        <div style={{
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
                        }}>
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

            <EditorModals
                deleteModalOpen={deleteModalOpen}
                setDeleteModalOpen={setDeleteModalOpen}
                confirmDelete={confirmDelete}
                insertModalOpen={insertModalOpen}
                setInsertModalOpen={setInsertModalOpen}
                insertType={insertType}
                setInsertType={setInsertType}
                insertContent={insertContent}
                setInsertContent={setInsertContent}
                confirmInsert={confirmInsert}
            />
        </>
    );
}

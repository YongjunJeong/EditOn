import {
    AppShell,
    Group,
    Burger,
    Text,
    Button,
    TextInput,
    SegmentedControl,
    Tooltip,
    ActionIcon
} from '@mantine/core';
import {
    IconWand,
    IconArrowBackUp,
    IconDeviceFloppy,
    IconArrowRight,
    IconDeviceDesktop,
    IconDeviceTablet,
    IconDeviceMobile
} from '@tabler/icons-react';
import React from 'react';

interface EditorTopBarProps {
    opened: boolean;
    toggle: () => void;
    triggerUndo: () => void;
    handleSave: () => void;
    isSaving: boolean;
    url: string;
    setUrl: (val: string) => void;
    loadUrl: (e?: React.FormEvent) => void;
    mode: 'edit' | 'browse';
    setMode: (val: 'edit' | 'browse') => void;
    device: string;
    setDevice: (val: string) => void;
    iframeRef: React.RefObject<HTMLIFrameElement | null>;
}

export function EditorTopBar({
    opened, toggle, triggerUndo, handleSave, isSaving,
    url, setUrl, loadUrl, mode, setMode, device, setDevice, iframeRef
}: EditorTopBarProps) {
    return (
        <AppShell.Header p="xs" style={{ background: '#141517', borderBottom: '1px solid #2C2E33' }}>
            <Group justify="space-between" align="center" style={{ height: '100%' }}>
                <Group>
                    <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
                    <Group gap={8} mr={16} onClick={() => window.location.reload()} style={{ cursor: 'pointer' }}>
                        <IconWand size={24} color="#6366f1" />
                        <Text fw={800} size="lg" variant="gradient" gradient={{ from: 'indigo', to: 'cyan', deg: 45 }}>
                            dom-tailor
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
    );
}

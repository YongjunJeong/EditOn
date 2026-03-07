import {
    AppShell, ScrollArea, Stack, Text, Box, Breadcrumbs, Badge, Paper, Kbd,
    Accordion, Group, ColorInput, TextInput, SegmentedControl, Select, Textarea
} from '@mantine/core';
import {
    IconTypography, IconPalette, IconClick, IconWand,
    IconAlignLeft, IconAlignCenter, IconAlignRight
} from '@tabler/icons-react';
import React from 'react';
import { SelectedElement } from '../types';

interface EditorSidebarProps {
    selectedElement: SelectedElement | null;
    setSelectedElement: React.Dispatch<React.SetStateAction<SelectedElement | null>>;
    updateStyle: (key: string, value: string) => void;
    currentTrigger: string;
    setCurrentTrigger: (val: string) => void;
    iframeRef: React.RefObject<HTMLIFrameElement | null>;
}

export function EditorSidebar({
    selectedElement, setSelectedElement, updateStyle, currentTrigger, setCurrentTrigger, iframeRef
}: EditorSidebarProps) {
    return (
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
                                                    value={selectedElement.styles?.color || ''}
                                                    onChange={(c) => updateStyle('color', c)}
                                                    leftSection={<IconWand size={12} />}
                                                />
                                                <TextInput
                                                    size="xs"
                                                    placeholder="Size"
                                                    value={selectedElement.styles?.fontSize || ''}
                                                    onChange={(e) => updateStyle('fontSize', e.target.value)}
                                                />
                                            </Group>
                                            <TextInput
                                                size="xs"
                                                placeholder="Font Family"
                                                value={selectedElement.styles?.fontFamily || ''}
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
                                                value={selectedElement.styles?.backgroundColor || ''}
                                                onChange={(c) => updateStyle('backgroundColor', c)}
                                            />
                                            <Group grow>
                                                <TextInput
                                                    size="xs"
                                                    label="Rounding"
                                                    value={selectedElement.styles?.borderRadius || ''}
                                                    onChange={(e) => updateStyle('borderRadius', e.target.value)}
                                                />
                                                <TextInput
                                                    size="xs"
                                                    label="Padding"
                                                    value={selectedElement.styles?.padding || ''}
                                                    onChange={(e) => updateStyle('padding', e.target.value)}
                                                />
                                            </Group>
                                            <Group grow>
                                                <TextInput
                                                    size="xs"
                                                    label="Margin"
                                                    value={selectedElement.styles?.margin || ''}
                                                    onChange={(e) => updateStyle('margin', e.target.value)}
                                                />
                                                <TextInput
                                                    size="xs"
                                                    label="Display"
                                                    value={selectedElement.styles?.display || ''}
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
    );
}

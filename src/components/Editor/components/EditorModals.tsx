import { Modal, Group, Button, Stack, SegmentedControl, Textarea, TextInput, Text } from '@mantine/core';
import React from 'react';

interface EditorModalsProps {
    deleteModalOpen: boolean;
    setDeleteModalOpen: (val: boolean) => void;
    confirmDelete: () => void;

    insertModalOpen: boolean;
    setInsertModalOpen: (val: boolean) => void;
    insertType: string;
    setInsertType: (val: string) => void;
    insertContent: string;
    setInsertContent: (val: string) => void;
    confirmInsert: () => void;
}

export function EditorModals({
    deleteModalOpen, setDeleteModalOpen, confirmDelete,
    insertModalOpen, setInsertModalOpen, insertType, setInsertType,
    insertContent, setInsertContent, confirmInsert
}: EditorModalsProps) {
    return (
        <>
            <Modal opened={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Delete Element" centered>
                <Text size="sm">Are you sure you want to delete this element?</Text>
                <Group justify="flex-end" mt="md">
                    <Button variant="default" onClick={() => setDeleteModalOpen(false)}>Cancel</Button>
                    <Button color="red" onClick={confirmDelete}>Delete</Button>
                </Group>
            </Modal>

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

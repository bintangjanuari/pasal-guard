'use client';

import { useState } from 'react';
import { NeuButton } from './NeuButton';

interface CopyButtonProps {
  text: string;
  label: string;
  copiedLabel?: string;
  variant?: 'primary' | 'secondary' | 'subtle';
  className?: string;
}

export function CopyButton({
  text,
  label,
  copiedLabel = 'Copied',
  variant = 'primary',
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts; ignore silently.
    }
  };

  return (
    <NeuButton
      variant={variant}
      size="sm"
      onClick={handleCopy}
      className={className}
    >
      {copied ? copiedLabel : label}
    </NeuButton>
  );
}


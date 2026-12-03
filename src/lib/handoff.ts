"use client";

import { useEffect } from "react";

const MAX_AGE_MS = 2 * 60 * 1000;

let pendingFiles: { files: File[]; at: number } | null = null;
let pendingText: { text: string; at: number } | null = null;

export function matchesAccept(file: File, accept: string) {
  const rules = accept
    .split(",")
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean);
  if (rules.length === 0) return false;
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

export function handOffFiles(files: File[]) {
  pendingFiles = { files, at: Date.now() };
  pendingText = null;
}

export function handOffText(text: string) {
  pendingText = { text, at: Date.now() };
  pendingFiles = null;
}

function takeFiles(accept: string) {
  const pending = pendingFiles;
  pendingFiles = null;
  if (!pending || Date.now() - pending.at > MAX_AGE_MS) return null;
  const files = pending.files.filter((file) => matchesAccept(file, accept));
  return files.length > 0 ? files : null;
}

function takeText() {
  const pending = pendingText;
  pendingText = null;
  if (!pending || Date.now() - pending.at > MAX_AGE_MS) return null;
  return pending.text;
}

export function useFileHandoff(accept: string, receive: (files: File[]) => void) {
  useEffect(() => {
    const files = takeFiles(accept);
    if (files) void Promise.resolve().then(() => receive(files));
  }, [accept, receive]);
}

export function useTextHandoff(receive: (text: string) => void) {
  useEffect(() => {
    const text = takeText();
    if (text !== null) void Promise.resolve().then(() => receive(text));
  }, [receive]);
}

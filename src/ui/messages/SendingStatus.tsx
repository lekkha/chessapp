/** Three dots and a few words, while the user waits for a reply. */
export function SendingStatus({ text }: { text: string }) {
  return (
    <p className="sending">
      <span className="sending-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {text}
    </p>
  );
}

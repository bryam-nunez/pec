import { useEffect, useRef, useState, type JSX } from "react";
import { useLanguage } from "../language";
import { Answer, ResultList } from "./answer";
import { type Chat, questionLimit } from "./use-chat";

type Pair = {
  turn: Chat["turns"][number];
  busy: boolean;
  resend: (question: string) => void;
};

const icons = {
  retry: "M20 5v6h-6 M4 19v-6h6 M20 11a8 8 0 0 0-14-4 M4 13a8 8 0 0 0 14 4",
  edit: "M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1z M14 6l4 4",
  copy: "M9 9h12v12H9z M15 6V3H3v12h3",
  done: "M4 12l5 5L20 6",
  failed: "M12 4v10 M12 19v1",
};

function Action({
  label,
  icon,
  click,
  disabled,
}: {
  label: string;
  icon: keyof typeof icons;
  click: () => void;
  disabled?: boolean;
}): JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={click}
      disabled={disabled}
      className="grid size-8 cursor-pointer place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-default disabled:opacity-40"
    >
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={icons[icon]} />
      </svg>
    </button>
  );
}

function Copy({ read }: { read: () => string }): JSX.Element {
  const { t } = useLanguage();
  const [icon, setIcon] = useState<"copy" | "done" | "failed">("copy");
  useEffect(() => {
    if (icon === "copy") return;
    const timer = window.setTimeout(() => setIcon("copy"), 2000);
    return (): void => window.clearTimeout(timer);
  }, [icon]);
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(read());
      setIcon("done");
    } catch {
      setIcon("failed");
    }
  }
  const labels = {
    copy: t("Copy", "Copiar"),
    done: t("Copied", "Copiado"),
    failed: t("Copy failed", "Error al copiar"),
  };
  return <Action label={labels[icon]} icon={icon} click={() => void copy()} />;
}

function EditButtons({ cancel, disabled }: { cancel: () => void; disabled: boolean }): JSX.Element {
  const { t } = useLanguage();
  const pill = "cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors";
  return (
    <div className="mt-3 flex justify-end gap-2">
      <button
        type="button"
        className={pill + " border bg-background hover:bg-accent"}
        onClick={cancel}
      >
        {t("Cancel", "Cancelar")}
      </button>
      <button
        type="submit"
        className={
          pill +
          " bg-foreground text-background hover:bg-foreground/85 disabled:cursor-default disabled:opacity-40"
        }
        disabled={disabled}
      >
        {t("Send", "Enviar")}
      </button>
    </div>
  );
}

function EditQuestion({ turn, resend, cancel, busy }: Pair & { cancel: () => void }): JSX.Element {
  const { t } = useLanguage();
  const prefix = turn.selection ? turn.question.slice(0, turn.question.indexOf("\n\n") + 2) : "";
  const [value, setValue] = useState(turn.question.slice(prefix.length));
  const editor = useRef<HTMLTextAreaElement>(null);
  const disabled = busy || !value.trim();
  useEffect(() => {
    const field = editor.current;
    if (!field) return;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, []);
  return (
    <form
      className="origin-top-right rounded-3xl bg-muted p-4 motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-150"
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled) resend(prefix + value.trim());
      }}
    >
      {prefix && <strong>{prefix}</strong>}
      <textarea
        ref={editor}
        aria-label={t("Edit question", "Editar pregunta")}
        value={value}
        rows={2}
        className="block max-h-[35dvh] min-h-14 w-full resize-none border-0 bg-transparent px-1 py-1 text-[15px] leading-6 outline-none [field-sizing:content]"
        maxLength={questionLimit - prefix.length}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === "Escape") {
            event.stopPropagation();
            cancel();
          } else if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (!event.repeat) event.currentTarget.form?.requestSubmit();
          }
        }}
      />
      <EditButtons cancel={cancel} disabled={disabled} />
    </form>
  );
}

export function MessagePair(props: Pair): JSX.Element {
  const { turn, busy, resend } = props;
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const answer = useRef<HTMLDivElement>(null);
  const retry = (
    <Action
      icon="retry"
      label={t("Retry", "Reintentar")}
      disabled={busy}
      click={() => resend(turn.question)}
    />
  );
  return (
    <div className="space-y-3">
      {editing ? (
        <EditQuestion {...props} cancel={() => setEditing(false)} />
      ) : (
        <div>
          <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-muted px-3 py-2">
            {turn.question}
          </p>
          <div className="mt-1 flex justify-end">
            {retry}
            <Action
              icon="edit"
              label={t("Edit", "Editar")}
              disabled={busy}
              click={() => setEditing(true)}
            />
            <Copy read={() => turn.question} />
          </div>
        </div>
      )}
      <div>
        <div ref={answer}>
          {turn.list ? <ResultList list={turn.list} /> : <Answer text={turn.answer} />}
        </div>
        <div className="mt-1 flex">
          <Copy
            read={() => (turn.list ? (answer.current?.innerText ?? turn.answer) : turn.answer)}
          />
          {retry}
        </div>
      </div>
    </div>
  );
}

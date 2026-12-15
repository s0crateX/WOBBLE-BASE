import { useLayoutEffect, useRef, type ComponentPropsWithoutRef } from 'react';

type Props = ComponentPropsWithoutRef<'textarea'> & {
  fieldRef?: React.RefObject<HTMLTextAreaElement | null>;
};

export function GrowingTextarea({ fieldRef, ...props }: Props) {
  const localRef = useRef<HTMLTextAreaElement>(null);
  const field = fieldRef ?? localRef;

  useLayoutEffect(() => {
    const el = field.current;
    if (!el || CSS.supports('field-sizing', 'content')) return;

    // Older mobile browsers need a new measurement after typing or rotating.
    const resize = () => {
      el.style.height = 'auto';
      const border = el.offsetHeight - el.clientHeight;
      el.style.height = el.scrollHeight + border + 'px';
    };
    resize();
    let width = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      resize();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [props.value, field]);

  return <textarea ref={field} {...props} />;
}

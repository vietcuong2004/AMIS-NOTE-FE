import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, Clock3, FileText, X } from 'lucide-react';
import { tourSteps, type TourPhase } from './tourSteps';
import { placeSpotlight, visibleSpotlight } from './spotlightLayout';

interface OnboardingTourProps {
  phase: TourPhase;
  onStart: () => void;
  onDefer: () => void;
  onSkip: () => void;
  onBack: () => void;
  onNext: () => void;
  onClose: () => void;
}

export function OnboardingTour({ phase, onStart, onDefer, onSkip, onBack, onNext, onClose }: OnboardingTourProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [layout, setLayout] = useState<ReturnType<typeof placeSpotlight> | null>(null);
  const step = typeof phase === 'number' ? tourSteps[phase] : null;
  const completed = phase === 'complete';
  const lastStep = phase === tourSteps.length - 1;

  useLayoutEffect(() => {
    const element = dialog.current!;
    const previousFocus = document.activeElement;
    if (typeof element.showModal === 'function') element.showModal();
    else element.open = true;
    return () => {
      if (typeof element.close === 'function') element.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [phase]);

  useLayoutEffect(() => {
    if (!step) {
      setLayout(null);
      return;
    }

    const panel = card.current!;
    const selector = `[data-onboarding-target="${step.target}"]:not([hidden])`;
    let target = document.querySelector<HTMLElement>(selector);
    let frame = 0;
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => scheduleMeasure());

    const measure = () => {
      const current = document.querySelector<HTMLElement>(selector);
      if (target !== current) {
        if (target) observer?.unobserve(target);
        target = current;
        if (target) observer?.observe(target);
      }
      const viewport = { width: document.documentElement.clientWidth || window.innerWidth,
        height: document.documentElement.clientHeight || window.innerHeight };
      const spot = target && visibleSpotlight(target, viewport);
      setLayout(spot ? placeSpotlight(spot, viewport, {
        width: panel.offsetWidth,
        height: Math.min(panel.scrollHeight, viewport.height - 24),
      }, step.placement) : null);
    };

    function scheduleMeasure() {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(measure);
    }

    if (target) {
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      observer?.observe(target);
    }
    observer?.observe(panel);
    measure();
    scheduleMeasure();
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, true);
    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, true);
    };
  }, [step]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
    if (event.key === 'Tab') {
      const buttons = Array.from(card.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
      const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (index === -1 || (event.shiftKey ? index === 0 : index === buttons.length - 1)) {
        event.preventDefault();
        (event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
      }
    }
  };

  const positioned = step && layout;
  const title = step?.title ?? (completed ? 'Tuyệt vời! Bạn đã sẵn sàng.' : 'Chào mừng bạn đến với Ghi chép!');
  const description = step?.description ?? (completed
    ? 'Bạn đã khám phá những tính năng cơ bản của Ghi chép. Giờ là lúc bắt đầu lưu giữ ý tưởng, tổ chức công việc và xây dựng không gian tri thức của riêng mình.'
    : 'Không gian để bạn lưu giữ ý tưởng, tổ chức công việc và chia sẻ tri thức cùng đồng nghiệp. Hãy dành một chút thời gian để khám phá những tính năng giúp công việc hằng ngày trở nên đơn giản hơn.');

  return createPortal(
    <dialog ref={dialog} className="onboarding-dialog no-print" aria-modal="true"
      aria-labelledby={titleId} aria-describedby={descriptionId} data-onboarding-phase={phase}
      onKeyDown={handleKeyDown} onCancel={event => { event.preventDefault(); onClose(); }}>
      {positioned
        ? <div aria-hidden="true" className="onboarding-spotlight" data-onboarding-highlight={step.target}
            style={{ left: layout.spot.left, top: layout.spot.top, width: layout.spot.right - layout.spot.left,
              height: layout.spot.bottom - layout.spot.top }} />
        : <div aria-hidden="true" className="onboarding-shade" />}
      <div className={positioned ? 'onboarding-popup onboarding-popup-positioned' : 'onboarding-popup onboarding-popup-centered'}
        data-side={positioned ? layout.side : undefined} data-summary={!step || undefined}
        style={positioned ? { left: layout.left, top: layout.top, maxHeight: layout.maxHeight,
          '--onboarding-pointer': `${layout.pointer}px` } as React.CSSProperties : undefined}>
        {positioned && <span aria-hidden="true" className="onboarding-pointer" />}
        <div ref={card} className="onboarding-card">
          <button type="button" aria-label="Đóng hướng dẫn" className="onboarding-close" onClick={onClose}><X size={20} /></button>
          {typeof phase === 'number'
            ? <p className="onboarding-step-label">Bước {phase + 1} / {tourSteps.length}</p>
            : <div className="onboarding-illustration" data-completed={completed || undefined} aria-hidden="true">
                <span className="onboarding-illustration-sheet" />
                <span className="onboarding-illustration-icon">{completed ? <Check size={38} /> : <FileText size={38} />}</span>
              </div>}
          <h2 ref={heading} tabIndex={-1} id={titleId}>{title}</h2>
          <p id={descriptionId} className="onboarding-description">{description}</p>
          {typeof phase === 'number' ? <>
            <div className="onboarding-progress" aria-hidden="true">
              {tourSteps.map((item, index) => <span key={item.target} data-current={index === phase || undefined} />)}
            </div>
            <div className="onboarding-step-actions">
              <button type="button" className="onboarding-text-button" onClick={onSkip}>Bỏ qua</button>
              <button type="button" className="onboarding-secondary" disabled={phase === 0} onClick={onBack}>Quay lại</button>
              <button type="button" className="onboarding-primary" onClick={onNext}>
                {lastStep ? 'Hoàn thành' : 'Tiếp theo'} {lastStep ? <Check size={16} aria-hidden="true" /> : <ArrowRight size={16} aria-hidden="true" />}
              </button>
            </div>
          </> : <>
            <p className="onboarding-note">
              {!completed && <Clock3 size={19} aria-hidden="true" />}
              {completed ? 'Cần thêm trợ giúp? Bạn luôn có thể xem lại hướng dẫn tại mục Trợ giúp (?).' : '7 bước khám phá · Khoảng 1 phút'}
            </p>
            <button type="button" className="onboarding-primary" onClick={completed ? onClose : onStart}>
              {completed ? 'Bắt đầu sử dụng' : 'Bắt đầu khám phá'} <ArrowRight size={18} aria-hidden="true" />
            </button>
            {!completed && <button type="button" className="onboarding-text-button onboarding-later" onClick={onDefer}>Để sau</button>}
          </>}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}

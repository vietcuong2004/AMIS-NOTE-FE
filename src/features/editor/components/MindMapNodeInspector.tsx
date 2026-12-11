import React, { useId, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Bold, Check, ChevronLeft, ChevronRight, Italic, SlidersHorizontal, Strikethrough, Underline, X } from 'lucide-react';
import { mindMapNodeText } from '@/mocks/mindMapTemplates';
import type { MindMapNode, MindMapNodeAppearance } from '@/types';
import { mindMapCardStyle, mindMapNodeDefaults, mindMapPalettes, type MindMapConnection } from '../utils/mindMapAppearance';
import { MindMapConnector } from './MindMapConnector';

type Tab = 'style' | 'text';

interface InspectorProps {
  node: MindMapNode | undefined;
  isRoot: boolean;
  connection?: MindMapConnection;
  onAppearanceChange: (patch: MindMapNodeAppearance) => void;
  onTextChange: (text: string) => void;
}

const borderStyles = [
  { value: 'solid', label: 'Đường liền' },
  { value: 'dashed', label: 'Đường đứt nét' },
  { value: 'dotted', label: 'Đường chấm' },
] as const;

const connectorStyles = [
  { value: 'curved', label: 'Đường cong' },
  { value: 'straight', label: 'Đường thẳng' },
  { value: 'elbow', label: 'Đường gấp khúc' },
] as const;

const fonts = ['Arial', 'Calibri', 'Georgia', 'Segoe UI', 'Times New Roman', 'Verdana'];
const fontSizes = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 60, 72];

function ColorControl({ label, color, disabled, onChange }: {
  label: string; color: string; disabled?: boolean; onChange: (color: string) => void;
}) {
  return <label className="mind-map-inspector-color">
    <input aria-label={label} type="color" value={color} disabled={disabled} onChange={event => onChange(event.target.value)} />
    <span aria-hidden="true">{color.toUpperCase()}</span>
  </label>;
}

export function MindMapNodeInspector({ node, isRoot, connection, onAppearanceChange, onTextChange }: InspectorProps) {
  const panelId = useId();
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<Tab>('style');
  const text = node ? mindMapNodeText(node) : '';
  const selectedName = text.trim().split('\n')[0] || node?.placeholder || 'Node chưa có nội dung';
  const appearance = { ...mindMapNodeDefaults(isRoot), ...node?.appearance };
  const lineStyle = connection?.connectionStyle ?? appearance.connectionStyle;
  const lineColor = connection?.connectionColor ?? appearance.connectionColor;
  const toggle = (key: 'bold' | 'italic' | 'underline' | 'strikethrough') => onAppearanceChange({ [key]: !appearance[key] });
  const tabOptions = [{ key: 'style', label: 'Kiểu' }, { key: 'text', label: 'Văn bản' }] as const;

  return <div className="mind-map-inspector-shell no-print" data-collapsed={collapsed || undefined}>
    <button type="button" className="mind-map-inspector-toggle" aria-controls={panelId} aria-expanded={!collapsed}
      aria-label={collapsed ? 'Mở tùy chỉnh node' : 'Thu gọn tùy chỉnh node'} onClick={() => setCollapsed(value => !value)}>
      {collapsed ? <ChevronLeft aria-hidden="true" size={17} /> : <ChevronRight aria-hidden="true" size={17} />}
    </button>
    <aside id={panelId} aria-label="Tùy chỉnh node" className="mind-map-inspector" hidden={collapsed}>
      <header className="mind-map-inspector-header">
        <SlidersHorizontal aria-hidden="true" size={20} />
        <div>
          <h2>Tùy chỉnh node</h2>
          {node && <p>Đang chọn: <strong>{selectedName}</strong></p>}
        </div>
        <button type="button" aria-label="Đóng tùy chỉnh node" onClick={() => setCollapsed(true)}><X aria-hidden="true" size={17} /></button>
      </header>
      <div role="tablist" aria-label="Tùy chỉnh node" className="mind-map-inspector-tabs">
        {tabOptions.map(({ key, label }) => <button key={key} type="button" role="tab" id={`${panelId}-tab-${key}`}
          aria-selected={tab === key} aria-controls={`${panelId}-fields`} tabIndex={tab === key ? 0 : -1}
          onKeyDown={event => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            const next = key === 'style' ? 'text' : 'style';
            setTab(next);
            document.getElementById(`${panelId}-tab-${next}`)?.focus();
          }}
          onClick={() => setTab(key)}>{label}</button>)}
      </div>
      <div id={`${panelId}-fields`} role="tabpanel" aria-labelledby={`${panelId}-tab-${tab}`} className="mind-map-inspector-scroll">
        {node ? <>
          <div className="mind-map-inspector-preview">
            <p>Xem trước</p>
            <div className="mind-map-inspector-preview-example">
              <div className="mind-map-inspector-preview-edge" aria-hidden="true">
                <MindMapConnector id={`${panelId}-preview`} parent={{ x: 1, y: 3, width: 2, height: 2 }} child={{ x: 37, y: 13, width: 1, height: 2 }}
                  primary connectionStyle={lineStyle} connectionColor={lineColor} />
              </div>
              <div className="mind-map-card" data-mind-map-node-preview data-map-root={isRoot || undefined}
                style={mindMapCardStyle(node, isRoot)}><span className="mind-map-text">{text || node.placeholder || 'Nhập nội dung…'}</span></div>
            </div>
          </div>
          {tab === 'style' ? <>
            <section className="mind-map-inspector-section">
              <h3>Màu đề xuất</h3>
              <div className="mind-map-inspector-palettes">
                {mindMapPalettes.map(palette => {
                  const active = appearance.fillEnabled && appearance.fillTransparency === 0 && appearance.borderEnabled &&
                    appearance.fillColor === palette.fillColor && appearance.borderColor === palette.borderColor && appearance.textColor === palette.textColor;
                  return <button key={palette.name} type="button" aria-label={`Màu đề xuất: ${palette.name}`} title={palette.name} aria-pressed={active}
                    style={{ backgroundColor: palette.fillColor, borderColor: palette.borderColor, color: palette.borderColor }}
                    onClick={() => onAppearanceChange({ fillEnabled: true, fillColor: palette.fillColor, fillTransparency: 0,
                      borderEnabled: true, borderColor: palette.borderColor, textColor: palette.textColor })}>
                    {active && <Check aria-hidden="true" size={15} />}
                  </button>;
                })}
              </div>
            </section>
            <section className="mind-map-inspector-section">
              <h3>Nền</h3>
              <div className="mind-map-inspector-row">
                <label><input type="checkbox" checked={appearance.fillEnabled} onChange={event => onAppearanceChange({ fillEnabled: event.target.checked })} />Tô màu nền</label>
                <ColorControl label="Màu nền" color={appearance.fillColor} disabled={!appearance.fillEnabled} onChange={fillColor => onAppearanceChange({ fillColor })} />
              </div>
              <label className="mind-map-inspector-row">
                <span>Độ trong suốt</span>
                <span className="mind-map-inspector-range">
                  <input type="range" aria-label="Độ trong suốt" min="0" max="100" value={appearance.fillTransparency} disabled={!appearance.fillEnabled}
                    onChange={event => onAppearanceChange({ fillTransparency: Number(event.target.value) })} />
                  <output>{appearance.fillTransparency}%</output>
                </span>
              </label>
            </section>
            <section className="mind-map-inspector-section">
              <h3>Đường viền</h3>
              <div className="mind-map-inspector-row">
                <label><input type="checkbox" checked={appearance.borderEnabled} onChange={event => onAppearanceChange({ borderEnabled: event.target.checked })} />Hiển thị đường viền</label>
                <ColorControl label="Màu đường viền" color={appearance.borderColor} disabled={!appearance.borderEnabled} onChange={borderColor => onAppearanceChange({ borderColor })} />
              </div>
              <label className="mind-map-inspector-row"><span>Độ dày</span>
                <select value={appearance.borderWidth} disabled={!appearance.borderEnabled} onChange={event => onAppearanceChange({ borderWidth: Number(event.target.value) })}>
                  {[1, 2, 3, 4, 5, 6, 8].map(size => <option key={size} value={size}>{size} px</option>)}
                </select>
              </label>
              <label className="mind-map-inspector-row"><span>Kiểu đường viền</span>
                <select value={appearance.borderStyle} disabled={!appearance.borderEnabled}
                  onChange={event => onAppearanceChange({ borderStyle: borderStyles.find(style => style.value === event.target.value)?.value })}>
                  {borderStyles.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </section>
            <section className="mind-map-inspector-section">
              <h3>Đường nối</h3>
              <label className="mind-map-inspector-row"><span>Kiểu đường nối</span>
                <select value={lineStyle} onChange={event => onAppearanceChange({ connectionStyle: connectorStyles.find(style => style.value === event.target.value)?.value })}>
                  {connectorStyles.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <div className="mind-map-inspector-row"><span>Màu đường nối</span>
                <ColorControl label="Màu đường nối" color={lineColor} onChange={connectionColor => onAppearanceChange({ connectionColor })} />
              </div>
            </section>
          </> : <>
            <section className="mind-map-inspector-section">
              <label className="mind-map-inspector-row"><span>Font chữ</span>
                <select value={appearance.fontFamily} onChange={event => onAppearanceChange({ fontFamily: event.target.value })}>
                  <option value="">Mặc định</option>
                  {fonts.map(font => <option key={font}>{font}</option>)}
                </select>
              </label>
              <label className="mind-map-inspector-row"><span>Cỡ chữ</span>
                <select value={appearance.fontSize} onChange={event => onAppearanceChange({ fontSize: Number(event.target.value) })}>
                  {fontSizes.map(size => <option key={size} value={size}>{size} px</option>)}
                </select>
              </label>
              <div className="mind-map-inspector-row"><span>Màu chữ</span>
                <ColorControl label="Màu chữ" color={appearance.textColor} onChange={textColor => onAppearanceChange({ textColor })} />
              </div>
            </section>
            <section className="mind-map-inspector-section">
              <h3>Định dạng</h3>
              <div className="mind-map-inspector-tools">
                {([{ key: 'bold', label: 'In đậm', Icon: Bold }, { key: 'italic', label: 'In nghiêng', Icon: Italic },
                  { key: 'underline', label: 'Gạch chân', Icon: Underline }, { key: 'strikethrough', label: 'Gạch ngang', Icon: Strikethrough }] as const)
                  .map(({ key, label, Icon }) => <button key={key} type="button" aria-label={label} title={label} aria-pressed={appearance[key]} onClick={() => toggle(key)}>
                    <Icon aria-hidden="true" size={16} />
                  </button>)}
              </div>
              <h3>Căn lề</h3>
              <div className="mind-map-inspector-tools">
                {([{ value: 'left', label: 'Căn trái', Icon: AlignLeft }, { value: 'center', label: 'Căn giữa', Icon: AlignCenter },
                  { value: 'right', label: 'Căn phải', Icon: AlignRight }] as const).map(({ value, label, Icon }) =>
                    <button key={value} type="button" aria-label={label} title={label} aria-pressed={appearance.align === value}
                      onClick={() => onAppearanceChange({ align: value })}><Icon aria-hidden="true" size={16} /></button>)}
              </div>
            </section>
            <section className="mind-map-inspector-section">
              <label className="mind-map-inspector-text"><strong>Nội dung văn bản</strong>
                <textarea value={text} rows={4} placeholder={node.placeholder ?? 'Nhập nội dung…'} onChange={event => onTextChange(event.target.value)} />
              </label>
            </section>
          </>}
        </> : <p className="mind-map-inspector-empty">Chọn một node trên sơ đồ để tùy chỉnh.</p>}
      </div>
    </aside>
  </div>;
}

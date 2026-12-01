// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Jacobo de Vera
// Status Bar API v1 client. Distributed with compatible mods so they remain standalone.
import {
    checking,
    props,
    shared,
    setShared,
    theme,
    run,
    openOverlay,
} from "herdr";
import { div, svg } from "gpui-kit";
import { h_flex, Button } from "gpui-base";

export const API_VERSION = 1;

export function requestKey(bar) {
    return `status-bar.v1.${bar}.request`;
}

export function performAction(action, cx) {
    if (action?.url && /^https?:\/\//.test(action.url)) cx.open_url(action.url);
    else if (action?.command) run(action.command, action.args ?? {});
    else if (action?.overlay) openOverlay(action.overlay);
}

const HOVER_PADDING = 4;

// The standalone mod and the bar share presentation and actions.
export function renderItem(item, options = {}) {
    const t = theme();
    const compact = options.variant === "compact";
    const label = compact ? (item.compactLabel ?? item.label) : item.label;
    const color = t[item.color] ?? t.muted;
    const actionable = Boolean(item.action) && !options.measure;
    const id = options.id ?? "status-item";
    const content = h_flex().items_center().gap(6).min_w(0);

    const icon = compact ? (item.compactIcon ?? item.icon) : item.icon;
    if (icon) content.child(svg(icon).size(13).flex_none());
    if (item.dot)
        content.child(
            div()
                .size(6)
                .rounded(3)
                .flex_none()
                .bg(t[item.dot] ?? color),
        );
    if (label) content.child(div().min_w(0).truncate().child(label));
    if (item.detail)
        content.child(
            div()
                .flex_none()
                .text_color(t[item.detail.color] ?? color)
                .child(
                    compact
                        ? (item.detail.compactLabel ?? item.detail.label)
                        : item.detail.label,
                ),
        );

    // The bar lays items out flush. Padding would round separately from the
    // gaps at each zoom, so the hover area is positioned outside the layout.
    const outset = options.flush ? HOVER_PADDING : 0;
    const tooltip = item.tooltip ?? item.label;
    const root = h_flex()
        .id(actionable ? `${id}-content` : id)
        .relative()
        .h(24)
        .px(HOVER_PADDING - outset)
        .min_w(0)
        .text_size(11.8)
        .text_color(color)
        .flex_none();
    if (options.width !== undefined) root.w(options.width);
    if (actionable)
        root.child(
            Button.new(id)
                .absolute()
                .top(0)
                .bottom(0)
                .left(-outset)
                .right(-outset)
                .p(0)
                .border(0)
                .rounded(4)
                .tooltip(tooltip)
                .accessibility_label(tooltip)
                .hover((style) => style.bg(t.hover))
                .on_click((_event, cx) => {
                    cx.stop_propagation();
                    if (options.onAction) options.onAction(cx);
                    else performAction(item.action, cx);
                }),
        );
    else if (!options.measure) root.tooltip(tooltip);
    return root.child(content);
}

export function itemKey(bar, item) {
    return `status-bar.v1.${bar}.item.${item}`;
}

export class StatusClient {
    constructor() {
        this.connection = props()?.statusBar ?? null;
        this.owner = `${Date.now()}-${Math.random()}`;
    }

    connected() {
        return Boolean(this.connection?.bar && this.connection?.item);
    }

    publish(item) {
        if (!this.connected() || checking()) return;

        const { bar, item: id } = this.connection;
        const request = shared(requestKey(bar));
        if (request?.api !== API_VERSION || !request.session) return;

        const key = itemKey(bar, id);
        const value = {
            api: API_VERSION,
            session: request.session,
            owner: this.owner,
            item,
        };
        if (JSON.stringify(shared(key)) !== JSON.stringify(value))
            setShared(key, value);
    }

    close() {
        if (!this.connected() || checking()) return;

        const { bar, item } = this.connection;
        const key = itemKey(bar, item);
        if (shared(key)?.owner === this.owner) setShared(key, null);
    }
}

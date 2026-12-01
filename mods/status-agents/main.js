// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Jacobo de Vera
import { View, div } from "gpui-kit";
import { agents } from "herdr";
import { StatusClient, renderItem } from "./client.js";

export default class AgentStatus extends View {
    init() {
        this.client = new StatusClient();
    }
    close() {
        this.client.close();
    }

    render() {
        const list = agents();
        const blocked = list.filter(
            (agent) => agent.status === "blocked",
        ).length;
        const noun = list.length === 1 ? "agent" : "agents";
        const needs = blocked === 1 ? "needs" : "need";

        const item = {
            label: `${list.length} ${noun}`,
            compactLabel: String(list.length),
            tooltip: `${list.length} ${noun} across all spaces${blocked ? ` · ${blocked} ${needs} you` : ""}`,
            dot: "dim",
            priority: blocked ? 100 : 70,
            keepVisible: blocked > 0,
        };
        if (blocked)
            item.detail = {
                label: `· ${blocked} ${needs} you`,
                compactLabel: `· ${blocked}!`,
                color: "blocked",
            };
        this.client.publish(item);
        return this.client.connected() ? div().size(0) : renderItem(item);
    }
}

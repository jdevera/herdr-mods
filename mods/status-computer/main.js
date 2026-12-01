// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Jacobo de Vera
import { View, div } from "gpui-kit";
import { checking, hc, spaces } from "herdr";
import { StatusClient, renderItem } from "./client.js";

export default class ComputerStatus extends View {
    init() {
        this.client = new StatusClient();
        this.details = new Map();
    }

    // Herdr's live state has only a machine's saved name, often an address.
    lookUp(name, cx) {
        if (!name || checking() || this.details.has(name)) return;

        this.details.set(name, null);
        cx.spawn(async (cx) => {
            try {
                const result = await hc(["machine", "ls", "--json"]);
                if (result.code !== 0) return;

                for (const machine of JSON.parse(result.stdout).machines ?? [])
                    this.details.set(machine.name, machine);
                cx.notify();
            } catch {
                // The tooltip still has the machine's saved name.
            }
        });
    }

    tooltip(space) {
        const subject = space?.name ? `Space “${space.name}” is` : "You are";
        if (!space?.machine) return `${subject} on this computer`;

        const machine = this.details.get(space.machine);
        const host = machine?.host || space.machine;
        const target = machine?.target;
        const address = target && target !== host ? ` (${target})` : "";
        return `${subject} on another computer: ${host}${address}`;
    }

    close() {
        this.client.close();
    }

    render(cx) {
        const space = spaces().find((space) => space.active);
        this.lookUp(space?.machine, cx);
        const label = space?.machine ?? "This computer";
        const item = {
            label,
            compactLabel: "",
            tooltip: this.tooltip(space),
            icon: `mods/workspace-chrome/${space?.machine ? "server" : "monitor"}.svg`,
            priority: 20,
            minWidth: 60,
            maxWidth: 220,
        };
        this.client.publish(item);
        return this.client.connected() ? div().size(0) : renderItem(item);
    }
}

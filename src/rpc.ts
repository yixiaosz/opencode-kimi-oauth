import { Rpc } from "@opencode/plugin/rpc"

export const Usage = Rpc.define({
  id: "opencode-kimi-oauth",
  events: {},
  methods: {
    usage: {
      input: { type: "object", properties: {}, additionalProperties: false },
      output: {
        type: "object",
        required: ["rows"],
        properties: {
          rows: {
            type: "array",
            items: {
              type: "object",
              required: ["label", "used", "limit"],
              properties: {
                label: { type: "string" }, used: { type: "number" }, limit: { type: "number" }, resetHint: { type: "string" },
              },
            },
          },
        },
      },
    },
  },
})

import { css } from "lit";

export default css`
  .card-config {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  ha-expansion-panel {
    --expansion-panel-content-padding: 0;
    --ha-card-border-radius: var(--ha-border-radius-md, 6px);
  }

  ha-expansion-panel ha-icon {
    color: var(--secondary-text-color);
  }

  .panel-content {
    padding: 12px;
  }
`;

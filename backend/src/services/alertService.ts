import logger from '@/monitoring/logger';
import { alertsTriggered } from '@/monitoring/metrics';
import { Severity } from '@/types';

/**
 * Advanced Alert Service for managing and triggering alerts
 */

export interface AlertConfiguration {
  id: string;
  name: string;
  description?: string;
  condition: string; // e.g., "failurePercentage > 10"
  enabled: boolean;
  notificationChannels: string[]; // 'email', 'slack', 'webhook'
  targets: {
    emails?: string[];
    slackChannels?: string[];
    webhooks?: string[];
  };
  escalation?: {
    enabled: boolean;
    levels: Array<{
      minutesAfter: number;
      targets: string[];
    }>;
  };
  deduplication?: {
    enabled: boolean;
    windowMinutes: number;
  };
}

export interface AlertEvent {
  id: string;
  alertId: string;
  alertName: string;
  severity: Severity;
  message: string;
  triggeredAt: Date;
  ruleId?: string;
  ruleName?: string;
  datasetId?: string;
  datasetName?: string;
  details?: Record<string, any>;
  source: 'rule_failure' | 'anomaly' | 'schema_change' | 'freshness';
}

export interface AlertStatus {
  status: 'open' | 'acknowledged' | 'resolved' | 'snoozed';
  acknowledgedAt?: Date;
  acknowledgedBy?: string;
  resolvedAt?: Date;
  snoozedUntil?: Date;
}

export class AlertService {
  private recentAlerts = new Map<string, AlertEvent>(); // For deduplication
  private alertStatuses = new Map<string, AlertStatus>(); // Track alert status

  /**
   * Evaluate if alert should be triggered
   */
  evaluateAlertCondition(
    condition: string,
    context: Record<string, any>,
  ): boolean {
    try {
      // eslint-disable-next-line no-new-func
      const evaluator = new Function(
        ...Object.keys(context),
        `return ${condition}`,
      );
      return evaluator(...Object.values(context));
    } catch (error) {
      logger.error('Alert condition evaluation failed', error);
      return false;
    }
  }

  /**
   * Trigger an alert
   */
  async triggerAlert(
    config: AlertConfiguration,
    event: Omit<AlertEvent, 'id' | 'alertId' | 'triggeredAt'>,
  ): Promise<AlertEvent | null> {
    if (!config.enabled) {
      return null;
    }

    const alert: AlertEvent = {
      ...event,
      id: this.generateAlertId(),
      alertId: config.id,
      triggeredAt: new Date(),
    };

    // Check deduplication
    if (config.deduplication?.enabled) {
      if (this.isDuplicate(alert, config.deduplication.windowMinutes)) {
        logger.debug('Alert deduplicated', { alertId: config.id });
        return null;
      }
    }

    // Store alert
    this.recentAlerts.set(alert.id, alert);
    this.alertStatuses.set(alert.id, { status: 'open' });

    // Record metric
    alertsTriggered.labels(config.name, event.severity).inc();

    logger.info('Alert triggered', {
      alertId: config.id,
      severity: event.severity,
      message: event.message,
    });

    // Queue notifications
    await this.queueNotifications(config, alert);

    return alert;
  }

  /**
   * Acknowledge an alert
   */
  acknowledgeAlert(
    alertId: string,
    acknowledgedBy: string,
  ): AlertStatus {
    const status = this.alertStatuses.get(alertId) || { status: 'open' as const };

    const updated: AlertStatus = {
      ...status,
      status: 'acknowledged',
      acknowledgedAt: new Date(),
      acknowledgedBy,
    };

    this.alertStatuses.set(alertId, updated);

    logger.info('Alert acknowledged', {
      alertId,
      acknowledgedBy,
    });

    return updated;
  }

  /**
   * Resolve an alert
   */
  resolveAlert(alertId: string): AlertStatus {
    const status = this.alertStatuses.get(alertId) || { status: 'open' as const };

    const updated: AlertStatus = {
      ...status,
      status: 'resolved',
      resolvedAt: new Date(),
    };

    this.alertStatuses.set(alertId, updated);

    logger.info('Alert resolved', { alertId });

    return updated;
  }

  /**
   * Snooze an alert
   */
  snoozeAlert(alertId: string, minutes: number): AlertStatus {
    const status = this.alertStatuses.get(alertId) || { status: 'open' as const };

    const snoozedUntil = new Date();
    snoozedUntil.setMinutes(snoozedUntil.getMinutes() + minutes);

    const updated: AlertStatus = {
      ...status,
      status: 'snoozed',
      snoozedUntil,
    };

    this.alertStatuses.set(alertId, updated);

    logger.info('Alert snoozed', { alertId, minutes });

    return updated;
  }

  /**
   * Get alert status
   */
  getAlertStatus(alertId: string): AlertStatus {
    return this.alertStatuses.get(alertId) || { status: 'open' as const };
  }

  /**
   * Queue notifications for an alert
   */
  private async queueNotifications(
    config: AlertConfiguration,
    alert: AlertEvent,
  ): Promise<void> {
    const notifications = [];

    // Route to channels
    for (const channel of config.notificationChannels) {
      if (channel === 'email' && config.targets.emails) {
        notifications.push(
          ...config.targets.emails.map((email) => ({
            channel: 'email',
            recipient: email,
            alert,
          })),
        );
      } else if (channel === 'slack' && config.targets.slackChannels) {
        notifications.push(
          ...config.targets.slackChannels.map((channelId) => ({
            channel: 'slack',
            recipient: channelId,
            alert,
          })),
        );
      } else if (channel === 'webhook' && config.targets.webhooks) {
        notifications.push(
          ...config.targets.webhooks.map((webhookUrl) => ({
            channel: 'webhook',
            recipient: webhookUrl,
            alert,
          })),
        );
      }
    }

    // TODO: Queue notifications for async processing
    logger.info('Notifications queued', {
      alertId: config.id,
      notificationCount: notifications.length,
    });
  }

  /**
   * Get alert templates
   */
  getAlertTemplates(): Record<string, AlertConfiguration> {
    return {
      rule_failure_high: {
        id: 'template-rule-failure-high',
        name: 'Rule Failure - High',
        description: 'Alert when rule fails for >10% of records',
        condition: 'failurePercentage > 10',
        enabled: true,
        notificationChannels: ['email', 'slack'],
        targets: {
          emails: ['admin@example.com'],
          slackChannels: ['#alerts'],
        },
        deduplication: {
          enabled: true,
          windowMinutes: 60,
        },
        escalation: {
          enabled: true,
          levels: [
            { minutesAfter: 30, targets: ['critical@example.com'] },
            { minutesAfter: 60, targets: ['manager@example.com'] },
          ],
        },
      },

      rule_failure_critical: {
        id: 'template-rule-failure-critical',
        name: 'Rule Failure - Critical',
        description: 'Alert immediately when critical rule fails',
        condition: 'severity === "critical"',
        enabled: true,
        notificationChannels: ['email', 'slack', 'webhook'],
        targets: {
          emails: ['oncall@example.com'],
          slackChannels: ['#critical-alerts'],
          webhooks: ['https://incident-api.example.com/webhooks'],
        },
        deduplication: {
          enabled: true,
          windowMinutes: 30,
        },
      },

      anomaly_detected: {
        id: 'template-anomaly',
        name: 'Anomaly Detected',
        description: 'Alert when high-confidence anomalies are detected',
        condition: 'source === "anomaly" && severity !== "low"',
        enabled: true,
        notificationChannels: ['slack'],
        targets: {
          slackChannels: ['#data-quality'],
        },
        deduplication: {
          enabled: true,
          windowMinutes: 120,
        },
      },

      schema_drift: {
        id: 'template-schema-drift',
        name: 'Schema Drift Detected',
        description: 'Alert on schema changes',
        condition: 'source === "schema_change"',
        enabled: true,
        notificationChannels: ['email'],
        targets: {
          emails: ['dba@example.com', 'data-team@example.com'],
        },
        deduplication: {
          enabled: false,
          windowMinutes: 0,
        },
      },

      data_stale: {
        id: 'template-data-stale',
        name: 'Data Freshness Alert',
        description: 'Alert when data is stale',
        condition: 'source === "freshness"',
        enabled: true,
        notificationChannels: ['slack'],
        targets: {
          slackChannels: ['#data-freshness'],
        },
        deduplication: {
          enabled: true,
          windowMinutes: 180,
        },
      },
    };
  }

  /**
   * Get alert statistics
   */
  getAlertStatistics(): {
    total: number;
    open: number;
    acknowledged: number;
    resolved: number;
    snoozed: number;
  } {
    let open = 0;
    let acknowledged = 0;
    let resolved = 0;
    let snoozed = 0;

    for (const status of this.alertStatuses.values()) {
      switch (status.status) {
        case 'open':
          open++;
          break;
        case 'acknowledged':
          acknowledged++;
          break;
        case 'resolved':
          resolved++;
          break;
        case 'snoozed':
          snoozed++;
          break;
      }
    }

    return {
      total: this.alertStatuses.size,
      open,
      acknowledged,
      resolved,
      snoozed,
    };
  }

  /**
   * Get recent alerts
   */
  getRecentAlerts(limit: number = 20): AlertEvent[] {
    return Array.from(this.recentAlerts.values())
      .sort((a, b) => b.triggeredAt.getTime() - a.triggeredAt.getTime())
      .slice(0, limit);
  }

  /**
   * Check if alert is duplicate
   */
  private isDuplicate(alert: AlertEvent, windowMinutes: number): boolean {
    const windowMs = windowMinutes * 60 * 1000;
    const now = Date.now();

    // Look for similar alert in recent window
    for (const [, recentAlert] of this.recentAlerts) {
      if (
        recentAlert.alertId === alert.alertId &&
        recentAlert.ruleId === alert.ruleId &&
        now - recentAlert.triggeredAt.getTime() < windowMs
      ) {
        return true;
      }
    }

    // Cleanup old alerts
    for (const [id, recentAlert] of this.recentAlerts) {
      if (now - recentAlert.triggeredAt.getTime() > 24 * 60 * 60 * 1000) {
        this.recentAlerts.delete(id);
      }
    }

    return false;
  }

  /**
   * Generate unique alert ID
   */
  private generateAlertId(): string {
    return `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

export default new AlertService();

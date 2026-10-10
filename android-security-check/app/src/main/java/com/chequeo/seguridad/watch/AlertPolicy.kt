package com.chequeo.seguridad.watch

import com.chequeo.seguridad.risk.RiskAssessment
import com.chequeo.seguridad.risk.RiskFlag
import com.chequeo.seguridad.risk.RiskLevel

/**
 * Decides which high-risk apps deserve a notification, remembering what was already reported
 * so the user is not alerted twice for the same app and the same dangerous capabilities.
 */
object AlertPolicy {

    /** Flags that change on their own (time window, informational) and must not re-trigger an alert. */
    private val volatileFlags = setOf(RiskFlag.RECENT, RiskFlag.GROK_NAME, RiskFlag.OTHER_STORE)

    data class Outcome(
        val newAlerts: List<RiskAssessment>,
        val known: Map<String, Set<String>>,
    )

    fun alertKey(assessment: RiskAssessment): Set<String> =
        assessment.flags.filterNot { it in volatileFlags }.map { it.name }.toSet()

    /**
     * Only apps currently at [RiskLevel.HIGH] are remembered; if an app drops below HIGH or is
     * uninstalled it is forgotten, so reappearing later alerts again.
     */
    fun evaluate(known: Map<String, Set<String>>, current: List<RiskAssessment>): Outcome {
        val high = current.filter { it.level == RiskLevel.HIGH }
        val alerts = high.filter { a ->
            val previous = known[a.signals.packageName]
            previous == null || !previous.containsAll(alertKey(a))
        }
        val updated = high.associate { it.signals.packageName to alertKey(it) }
        return Outcome(alerts, updated)
    }

    fun encode(known: Map<String, Set<String>>): Set<String> =
        known.map { (pkg, flags) -> pkg + "|" + flags.sorted().joinToString(",") }.toSet()

    fun decode(stored: Set<String>): Map<String, Set<String>> =
        stored.mapNotNull { entry ->
            val sep = entry.indexOf('|')
            if (sep <= 0) return@mapNotNull null
            val flags = entry.substring(sep + 1).split(',').filter { it.isNotEmpty() }.toSet()
            entry.substring(0, sep) to flags
        }.toMap()
}

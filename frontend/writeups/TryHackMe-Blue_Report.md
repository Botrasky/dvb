---
title: Blue
slug: tryhackme-blue
summary: I verified SYSTEM access on a Windows server. Could I prove when I gained it?
topic: general
difficulty: Easy
platform: TryHackMe
cover: /assets/writeup-covers/tryhackme-blue.svg
date: 2026-12-14
status: published
---

# Blue

**Dos Vathanak Botra · TryHackMe · 14 December 2026**

| At a glance | Lab record |
| --- | --- |
| Environment | Windows Server 2012 R2 Datacenter, build 9600, x64 |
| Finding | MS17-010 affecting SMB on TCP 445 |
| Impact | Remote command execution and confirmed SYSTEM access |
| Tools | Nmap, Metasploit Framework, CrackStation |
| Challenge status | Three flag files located. Contents and submissions unverified. |

## Two sessions, eleven minutes apart

At 13:58:40 in Phnom Penh, I had a Windows command shell, a text interface that let me run commands on the lab server. At 14:09:40, a second session opened. When I checked its identity, Windows reported **SYSTEM**. Could I say that I had escalated my privileges in those eleven minutes?

I went back to the transcript. The first session showed the Windows version. The second showed the account I was running as. I had recorded two different facts about the same machine. I could demonstrate extensive control over the server, but the first session’s identity was missing from my log.

That gap shaped how I wrote up Blue. For each finding, I asked which line of evidence supported it and where that evidence stopped.

## Scope and initial finding

I worked only on the Windows server assigned to me in TryHackMe’s Blue room. I wanted to assess the impact of the reported SMB weakness, verify my access level, and document which challenge objectives I could support with evidence.

SMB is the Windows network protocol commonly used for sharing files and printers. My first lead came from an Nmap scan. I no longer have that output, so the earliest check I can quote comes from the Metasploit transcript. It identified Windows Server 2012 R2 Datacenter and reported a likely match for MS17-010.

```text
Host is likely VULNERABLE to MS17-010!
Windows Server 2012 R2 Datacenter 9600 x64 (64-bit)
```

**Evidence A · Service check.** I split the recorded line for readability and removed the host address. MS17-010 is Microsoft’s bulletin covering several SMB vulnerabilities. The check didn’t identify which individual vulnerability applied, so I used the bulletin number throughout my report.

## Reading the session timeline

The log used a UTC−08:00 offset. I converted both entries to Phnom Penh time (UTC+07:00) before comparing them. That explains why the console shows 13 December while my lab notes say 14 December.

| Session | Original time, 13 Dec | Phnom Penh, 14 Dec |
| --- | --- | --- |
| 1 · Windows shell | 22:58:40 | 13:58:40 |
| 2 · Meterpreter | 23:09:40 | 14:09:40 |

### What the first shell proved

In the assigned lab, the EternalBlue exercise resulted in a remote command shell. The session record and Windows banner were my evidence that the impact went beyond a scanner warning.

```text
Command shell session 1 opened […]
Microsoft Windows [Version 6.3.9600]
```

**Evidence B · Initial access.** The build number matched the earlier service check. That consistency helped me connect the two observations. The banner describes the operating system, so I still needed a separate identity check.

### What the second session proved

Meterpreter gave me a different interface to the same lab machine. The most important line in my second session was the identity result.

```text
Server username: NT AUTHORITY\SYSTEM
```

**Evidence C · Account identity.** SYSTEM is a highly privileged local Windows account. This result established the authority of my second session. The first shell could already have held those privileges.

> **What I would record next time** — I would capture the identity and timestamp at the start of each session. Comparing those records would let me say whether the account changed, even if the tools changed too.

### A mistake in my transcript

I pasted part of a console prompt into the input and also mistyped a session command. One response began with “Unknown command.” A later line confirmed that interaction with session 2 had started. The console had rejected my input. That error alone gave me no reason to conclude that the Windows host had disconnected.

**Evidence H · Troubleshooting.** The transcript ends without a termination record. I can explain the input error, but I can’t establish what eventually ended the session.

## What the access exposed

### Process activity

I reviewed the running processes and recorded a change from process ID 288 to 636. My process notes identify 636 as the Windows Print Spooler, `spoolsv.exe`, running as SYSTEM. The transcript confirms that my session moved from one running process to the other.

**Evidence D · Process context.** The identity check already showed SYSTEM before this change. That order matters. It rules out using the process change as the first evidence of elevated access. The process name alone also gives me no basis to call the Print Spooler vulnerable.

### Local account exposure

I observed local account records for Administrator, Guest, and the lab user Jon. A password hash is a value derived from a password. Exposure of that value can put an account at risk even when the password itself never appears in the original record.

| Evidence | What I recorded |
| --- | --- |
| E · Account record | The lab user’s local account identifier was 1002. I withheld the hash. |
| F · Recovery notes | My notes record one exact NTLM match in CrackStation for the same account. I withheld the recovered value. |

The match connected the recovery result to the account I had observed. My records show no password login attempt, so I can’t verify whether sign-in would have worked. My original draft references a screenshot for evidence F. This public report summarizes the notes without reproducing the credential image.

### Three files, three different locations

The search returned three entries. I kept their locations and sizes because they describe the scope of the search without revealing challenge answers.

| Evidence G · Location | File size |
| --- | ---: |
| Root of the system drive | 24 bytes |
| Windows system configuration directory | 34 bytes |
| Lab user’s Documents folder | 37 bytes |

The entries span system and user locations. The search output records file metadata. It does not establish that I opened the files or submitted answers. I also kept the file modification dates separate from the session timeline. Those dates describe the files, not when I found them.

## MITRE ATT&CK mapping

I mapped three observations to ATT&CK so a defender can connect the lab record to recognizable activity. These are my classifications, not alerts from a monitoring product.

| Technique | Evidence from my session |
| --- | --- |
| [T1057 · Process Discovery](https://attack.mitre.org/techniques/T1057/) | D · I reviewed the process list and identified the process associated with PID 636. |
| [T1003 · OS Credential Dumping](https://attack.mitre.org/techniques/T1003/) | E · The session exposed local Windows account hash records. |
| [T1083 · File and Directory Discovery](https://attack.mitre.org/techniques/T1083/) | G · The search returned three file entries across different directories. |

## Findings and remediation

### Critical · Remote access through SMB

The lab server exposed a vulnerable SMB service, and I confirmed remote execution with SYSTEM access on the host. That level of control is why I rated the finding Critical. The rating applies to this lab configuration. A server running the same Windows version would need its own patch and exposure assessment.

**Fix first.** Apply the relevant Microsoft security updates, disable SMBv1 where unnecessary, and limit SMB access to trusted systems that need it.

**How I would verify the fix.** Check the installed update inventory, confirm the approved SMB configuration, and review the network access rules. Verify that required file shares still work for authorized clients and that access from outside the approved group is blocked.

### Account exposure after compromise

I treated the exposed account records as a consequence of the server compromise. A second independent vulnerability would require evidence of a separate weakness. The recovery result still matters because patching the server cannot invalidate an exposed password.

**Follow-up.** Rotate affected credentials after containing the host, check for reuse, and review authentication records for unexpected activity. I would verify completion against the account reset records. These are proposed checks. I did not perform remediation in the room.

## What I would hand to a SOC analyst

I would start with the two session timestamps and the host’s time zone. I would ask for endpoint process activity and SMB network records around that window, then compare them with the session times. My first question would be whether the host telemetry can establish the first shell’s identity. That is the biggest gap in my own evidence.

My takeaway from Blue is simple. **Record the account when access begins.** I saved enough evidence to show the impact of the SMB finding. One more observation at 13:58 could have answered the question I still had at 14:09.

## References and credit

- [TryHackMe · Blue](https://tryhackme.com/room/blue) — the assigned training room.
- [Microsoft · Security Bulletin MS17-010](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010) — affected software and security updates.
- MITRE ATT&CK — the three technique pages linked above, reviewed 14 December 2026.
- [NIST SP 800-115](https://csrc.nist.gov/pubs/sp/800/115/final) and [PTES](https://pentest-standard.readthedocs.io/) — assessment and reporting references.
- I consulted Philopater Shenouda’s *TryHackMe Blue WriteUP Walkthrough with Answers* during the exercise. I excluded walkthrough answers from my results.
- My evidence consists of my lab notes and selected Metasploit transcript excerpts. A–H correspond to the appendices in my original report. I removed network identifiers, credentials, and challenge answers from this edition.

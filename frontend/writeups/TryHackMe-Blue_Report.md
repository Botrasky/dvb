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

**Tested target** · `10.49.166.29` · `WIN-JO6REVNMMMP` · TryHackMe Blue training machine.

SMB is the Windows network protocol commonly used for sharing files and printers. My first lead came from an Nmap scan. I no longer have that output, so the earliest check I can quote comes from the Metasploit transcript. It identified Windows Server 2012 R2 Datacenter and reported a likely match for MS17-010.

**Evidence A · Service check.** I split the recorded line for readability and retained the tested lab address. MS17-010 is Microsoft’s bulletin covering several SMB vulnerabilities. The check didn’t identify which individual vulnerability applied, so I used the bulletin number throughout my report.

## Reading the session timeline

The log used a UTC−08:00 offset. I converted both entries to Phnom Penh time (UTC+07:00) before comparing them. That explains why the console shows 13 December while my lab notes say 14 December.

| Session | Original time, 13 Dec | Phnom Penh, 14 Dec |
| --- | --- | --- |
| 1 · Windows shell | 22:58:40 | 13:58:40 |
| 2 · Meterpreter | 23:09:40 | 14:09:40 |

### What the first shell proved

In the assigned lab, the EternalBlue exercise resulted in a remote command shell. The session record and Windows banner were my evidence that the impact went beyond a scanner warning.

**Evidence B · Initial access.** The build number matched the earlier service check. That consistency helped me connect the two observations. The banner describes the operating system, so I still needed a separate identity check.

### What the second session proved

Meterpreter gave me a different interface to the same lab machine. The most important line in my second session was the identity result.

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
| E · Account record | The lab user’s local account identifier was 1002. The hash fields are redacted in the session excerpt; the supplied recovery screenshot shows the NTLM result. |
| F · Recovery notes | The supplied screenshot records one exact NTLM match for Jon. The recovered lab password is shown openly below. |

The match connected the recovery result to the account I had observed. My records show no password login attempt, so I can’t verify whether sign-in would have worked. The recovery screenshot is included in evidence F, with the lab hash and result visible.

### Three files, three different locations

The search returned three entries. I kept their locations and sizes because they describe the scope of the search without revealing challenge answers.

| Evidence G · Location | File size |
| --- | ---: |
| Root of the system drive | 24 bytes |
| Windows system configuration directory | 34 bytes |
| Lab user’s Documents folder | 37 bytes |

The entries span system and user locations. The search output records file metadata. It does not establish that I opened the files or submitted answers. I also kept the file modification dates separate from the session timeline. Those dates describe the files, not when I found them.

## Recorded commands and outputs

These are all the command and output excerpts available in my supplied core note, grouped by stage. They are selected records, not an uninterrupted terminal history. I retained recorded syntax and original session timestamps. The assigned target address and supplied recovery screenshot are visible. Credential fields remain redacted in transcript text. Only the local connection address remains a labelled placeholder. Missing commands are identified rather than filled in from a walkthrough.

### A · SMB vulnerability check

I began with an Nmap scan using the vulnerability script category. The original scan command and its output were not retained. The next available evidence is this Metasploit assessment of the assigned server.

```text
[+] 10.49.166.29:445 - Host is likely VULNERABLE to MS17-010! - Windows Server 2012 R2 Datacenter 9600 x64 (64-bit)
[+] 10.49.166.29:445 - The target is vulnerable.
```

The check reported an SMB weakness and identified the Windows version. TCP 445 is the service endpoint shown in the log. I used that result to assess the server, then compared it with the Windows banner after access was established. The command that launched this check is absent from my saved excerpts.

### B · Initial command shell

My exercise used Metasploit’s EternalBlue module. This is the connection result I saved. The module selection, option settings and execution command are missing from these excerpts, so I have not reconstructed them.

```text
[*] Command shell session 1 opened ([LOCAL IP]:4444 -> 10.49.166.29:49325) at 2026-12-13 22:58:40 -0800

Shell Banner:
Microsoft Windows [Version 6.3.9600]
```

Session 1 was a remote Windows command shell. The connection line records the local and target endpoints. Its timestamp converts to 14 December at 13:58:40 in Phnom Penh. The version banner is consistent with the earlier operating-system identification. No account identity appears in this excerpt.

### C · Meterpreter and account identity

I backgrounded the shell and upgraded the session to Meterpreter. My notes describe those actions, but the upgrade commands are not included. The saved connection line and identity command are shown below.

```text
[*] Meterpreter session 2 opened ([LOCAL IP]:4433 -> 10.49.166.29:49377) at 2026-12-13 23:09:40 -0800

meterpreter > getuid
Server username: NT AUTHORITY\SYSTEM
```

The getuid command asks which account the session is running as. Its output confirms SYSTEM in session 2, opened eleven minutes after session 1. That verifies my access level at this point. It does not establish whether the original shell had a different privilege level.

### D · Process migration

I inspected the process list. My notes identify PID 636 as spoolsv.exe, the Print Spooler, running as SYSTEM. The full process-list output and its command were not retained in these excerpts. I did retain the migration command and result.

```text
meterpreter > migrate 636
[*] Migrating from 288 to 636...
[*] Migration completed successfully.
```

The number 636 is the destination process identifier. The first response records the session’s original process, 288, and the destination. The final response confirms that the session moved successfully. I had already verified SYSTEM before this move. The result does not demonstrate a separate privilege escalation or a Print Spooler vulnerability.

### E · Local account records

I then obtained the local account hash records. My notes list Administrator, Guest and Jon. The excerpt below preserves Jon’s account record, with the hash fields redacted in text. The supplied screenshot preserves the NTLM result.

```text
meterpreter > hashdump
Jon:1002:[LM HASH REDACTED]:[NTLM HASH REDACTED]:::
```

The hashdump command returned local account credential records. In Jon’s line, 1002 is the account’s relative identifier, followed by the LM and NTLM hash fields. My next task used the NTLM value. The exposure demonstrated a consequence of SYSTEM access. The supplied screenshot records the NTLM lookup result from the assigned TryHackMe training machine.

### F · Password recovery result

I submitted Jon’s NTLM hash to CrackStation through its website. This stage did not use a terminal command. The supplied screenshot shows one submitted hash, one recovered result and an exact match.

![CrackStation screenshot showing one exact NTLM match and Jon’s recovered lab password](/assets/lab-evidence/blue-crackstation.webp)

Evidence F · CrackStation reports one exact NTLM match for Jon’s lab hash. The recovered lab password is visible in the result row. This screenshot shows a recovery result; it does not demonstrate a Windows login or contain the three flag values.

The recorded match links the lookup result to the account observed in the session. The screenshot displays Jon’s NTLM hash and the recovered lab password in the green exact-match row. No password-based login is present in the saved evidence.

### G · File discovery

I searched for filenames matching the flag pattern. The command and results below reproduce the saved excerpt. I kept the paths, sizes and original timestamp formatting, without publishing challenge answers.

```text
meterpreter > search -f flag*.txt /s

Found 3 results...
==================

Path                                  Size (bytes)  Modified (UTC)
----                                  ------------  --------------
c:\Users\Jon\Documents\flag3.txt      37            2026-07-31 13:29:31 -0700
c:\Windows\System32\config\flag2.txt  34            2026-07-31 13:26:04 -0700
c:\flag1.txt                          24            2026-07-31 13:24:49 -0700
```

The filename pattern matches names beginning with flag and ending in .txt. The result lists three files across user and system directories. These are discovery results. There is no saved command reading their contents or submitting answers. The original output labels the dates as UTC while displaying a -0700 offset. I preserve that inconsistency and do not use file modification times to date my session.

### H · A rejected command and its correction

During session handling, I used session in the singular. This saved excerpt captures the error and my correction.

```text
msf post(multi/manage/shell_to_meterpreter) > session -i 2
[-] Unknown command: session. Did you mean sessions? Run the help command for more details.
msf post(multi/manage/shell_to_meterpreter) > sessions -i 2
[*] Starting interaction with 2...
```

The first command was rejected by the Metasploit console. I corrected it to sessions, with -i 2 selecting interaction with session 2. The final line confirms that interaction started. This was an input error, and that response alone does not show that the target or session had disconnected. The excerpt has no timestamp, so I cannot position it precisely within the session timeline.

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
- My evidence consists of my lab notes and selected Metasploit transcript excerpts. A–H correspond to the appendices in my original report. The target address and supplied recovery screenshot are included with the owner’s approval. Credential fields remain redacted in transcript text. The local connection address remains hidden. Flag contents were not supplied.

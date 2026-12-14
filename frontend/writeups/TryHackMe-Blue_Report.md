---
title: Blue
slug: tryhackme-blue
summary: How an SMB finding led to SYSTEM access, a recovered lab password and three discovered flag files.
topic: general
difficulty: Easy
platform: TryHackMe
cover: /assets/writeup-covers/tryhackme-blue.svg
date: 2026-12-14
status: published
---

# Blue

**Dos Vathanak Botra · TryHackMe · 14 December 2026**

## From an SMB finding to SYSTEM access

Blue gave me a practical way to connect a vulnerability finding to its impact on a Windows server. I worked through the assigned TryHackMe machine, checked the identity of my remote session, examined local account records and recovered a lab password. I then located three challenge files across system and user directories.

I used [Philopater Shenouda’s Blue walkthrough](https://medium.com/@PhilopaterSh/tryhackme-blue-writeup-walkthrough-with-answers-765c273485e2) as a reference during the exercise. The terminal excerpts and screenshot in this article come from my saved lab evidence. I have added cited explanations to make the decisions and results easier to follow.

| Lab detail | My session |
| --- | --- |
| Target | `10.49.166.29` · `WIN-JO6REVNMMMP` |
| System | Windows Server 2012 R2 Datacenter, build 9600, x64 |
| Local connection address | `192.168.170.37` |
| Tools | Nmap · Metasploit Framework · CrackStation |
| Date | 14 December 2026 · Asia/Phnom_Penh |

## 01 · Identify the SMB weakness

I started by scanning the assigned target. My notes record an Nmap scan using `--script vuln`, which pointed to MS17-010. That finding gave me a specific service and weakness to investigate. The saved Metasploit check records what the target reported.

```text
[+] 10.49.166.29:445 - Host is likely VULNERABLE to MS17-010! - Windows Server 2012 R2 Datacenter 9600 x64 (64-bit)
[+] 10.49.166.29:445 - The target is vulnerable.
```

The important parts were the endpoint `10.49.166.29:445`, the MS17-010 result and the Windows Server identification. Together, they connected the reported weakness to the machine I was testing. I kept MS17-010 as the finding name because this excerpt identifies the bulletin rather than one individual CVE.

> **Reference context** — [Microsoft’s MS17-010 bulletin](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010) describes SMBv1 flaws whose most severe impact is remote code execution. That explains why this finding deserved attention beyond ordinary file-sharing exposure.

With a matching SMB finding in the lab, my next step was to assess whether it could lead to access. I followed the EternalBlue exercise described in the walkthrough and saved the resulting session record.

## 02 · Establish a Windows command shell

I used Metasploit’s EternalBlue module against the assigned server. At 13:58:40 in Phnom Penh, the connection opened a Windows command shell.

```text
[*] Command shell session 1 opened (192.168.170.37:4444 -> 10.49.166.29:49325) at 2026-12-13 22:58:40 -0800

Shell Banner:
Microsoft Windows [Version 6.3.9600]
```

The connection line links my local endpoint to the target and assigns the new connection **session 1**. Below it, Windows reports version `6.3.9600`, consistent with the earlier server identification.

This was the first recorded result demonstrating remote command execution. A vulnerability check had identified a possible attack path, and the shell connection showed that the exercise had produced access on the target. I then moved on to inspecting the session itself.

## 03 · Upgrade the session and check my identity

I backgrounded the command shell and upgraded it to Meterpreter. This gave me a session interface for the process, account and file inspection tasks that followed. Once session 2 opened, I ran `getuid` to check which account it was using.

```text
[*] Meterpreter session 2 opened (192.168.170.37:4433 -> 10.49.166.29:49377) at 2026-12-13 23:09:40 -0800

meterpreter > getuid
Server username: NT AUTHORITY\SYSTEM
```

The decisive line was `Server username: NT AUTHORITY\SYSTEM`. It confirmed that my Meterpreter session was running with SYSTEM privileges, a highly privileged local Windows identity.

The two recorded connections were eleven minutes apart. The timestamps in the logs use UTC−08:00, so I converted them to Phnom Penh time for the timeline.

| Session | Original timestamp · 13 December | Phnom Penh · 14 December |
| --- | --- | --- |
| 1 · Command shell | 22:58:40 −08:00 | 13:58:40 |
| 2 · Meterpreter | 23:09:40 −08:00 | 14:09:40 |

> **Reference context** — [Rapid7 documents shell and Meterpreter sessions separately](https://docs.rapid7.com/metasploit/manage-meterpreter-and-shell-sessions/). [Philopater’s walkthrough](https://medium.com/@PhilopaterSh/tryhackme-blue-writeup-walkthrough-with-answers-765c273485e2) includes shell conversion as part of the Blue exercise. I describe my result as a session upgrade followed by identity verification.

## 04 · Inspect the process context

After checking my identity, I inspected the running processes. My process notes identify PID `636` as `spoolsv.exe`, the Windows Print Spooler, running as SYSTEM. I selected that process for the exercise’s migration step.

```text
meterpreter > migrate 636
[*] Migrating from 288 to 636...
[*] Migration completed successfully.
```

The first response records the source process, `288`, and the destination, `636`. The final response confirms that the move completed. This helped me distinguish the account associated with the session from the running process hosting it.

The identity check had already returned SYSTEM before the migration. I therefore treat this as a change of process context. It does not establish a new privilege level or a flaw in the Print Spooler itself.

## 05 · Examine the local account records

With SYSTEM access confirmed, I examined the local account hash records using `hashdump`. My notes list Administrator, Guest and Jon. Jon was the lab account whose record I followed into the password-recovery stage.

```text
meterpreter > hashdump
Jon:1002:aad3b435b51404eeaad3b435b51404ee:ffb43f0de35be4d9917ac0cc8ad57f8d:::
```

| Part of the record | What it tells me |
| --- | --- |
| `Jon` | The local account name. |
| `1002` | The account’s relative identifier in my saved record. |
| First hash field | The LM hash field shown by the tool. |
| Second hash field | The NTLM hash I submitted to CrackStation. |

Reading the fields mattered because I needed to carry the correct value into the next step. I used the NTLM field `ffb43f0de35be4d9917ac0cc8ad57f8d` and compared it with the value shown in my recovery screenshot.

## 06 · Recover the lab password

I submitted Jon’s NTLM hash to CrackStation through its website. The result reported one submitted hash and one recovered match. The screenshot below is the evidence I kept from that step.

![My CrackStation result showing one NTLM match for Jon’s lab hash and the recovered password](/assets/lab-evidence/blue-crackstation.webp)

Evidence F · The input hash matches Jon’s NTLM field in evidence E. CrackStation reports one cracked result and displays the recovered lab password.

| Recovery detail | Recorded result |
| --- | --- |
| Account | `Jon` |
| NTLM hash | `ffb43f0de35be4d9917ac0cc8ad57f8d` |
| Recovered lab password | `alqfna22` |
| CrackStation summary | 1 submitted · 1 cracked · exact match |

The connection between evidence E and F is the matching hash. It shows how the account record I obtained led to the recovered password. This made the impact of the exposed account data concrete, even though the original record contained a hash rather than a plaintext password.

## 07 · Locate the three challenge files

I next searched for filenames beginning with `flag` and ending in `.txt`. The saved search returned three results.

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

| Location | Result | Why the location matters |
| --- | --- | --- |
| System drive root | `C:\flag1.txt` · 24 bytes | A file directly under the drive root. |
| Windows configuration directory | `C:\Windows\System32\config\flag2.txt` · 34 bytes | A sensitive system configuration location. |
| Jon’s Documents folder | `C:\Users\Jon\Documents\flag3.txt` · 37 bytes | A user-owned document location. |

The useful result was the spread across both system and user directories. It gave me specific file locations to report rather than a general claim that I could search the machine.

> **Reference context** — [Hritik Arya’s Blue writeup](https://medium.com/@hritikarya47/tryhackme-blue-walkthrough-7a0356c37669) explains the room’s location hints by connecting them to Windows directories. My recorded search lists the three paths shown above. The file discovery output is my evidence for this stage.

## 08 · Correct a session-handling mistake

One useful part of my saved transcript is a mistake. While managing the sessions, I typed `session` in the singular. Metasploit rejected it and suggested the plural form.

```text
msf post(multi/manage/shell_to_meterpreter) > session -i 2
[-] Unknown command: session. Did you mean sessions? Run the help command for more details.
msf post(multi/manage/shell_to_meterpreter) > sessions -i 2
[*] Starting interaction with 2...
```

I changed the command to `sessions -i 2`. The `-i 2` argument selected interaction with session 2, and the response confirmed that interaction started. Reading the error message was enough to identify the input problem.

This reminded me to check which console I am using. A Metasploit command prompt, a Windows shell and a Meterpreter session accept different commands. A rejected console command does not, by itself, establish that the remote host disconnected.

## What the lab taught me

The strongest part of this exercise was connecting each result to a question. The SMB check identified a weakness, the shell showed its impact, `getuid` verified my access level, and the account record supplied the exact hash used in the recovery result.

For a future run, I would save the complete terminal history and capture account identity as soon as the first shell opens. That would make it easier to explain the starting privilege level and show the full sequence without gaps.

### How I would investigate this as a SOC analyst

I would begin with the target address and the two session times. I would compare SMB network activity and endpoint process events around that window, then review authentication activity for the exposed account. Those are proposed investigation steps informed by the lab, rather than actions I performed in the room.

| ATT&CK technique | Observation in this exercise |
| --- | --- |
| [T1057 · Process Discovery](https://attack.mitre.org/techniques/T1057/) | My process notes identify the process used in evidence D. |
| [T1003 · OS Credential Dumping](https://attack.mitre.org/techniques/T1003/) | Evidence E contains a local account hash record. |
| [T1083 · File and Directory Discovery](https://attack.mitre.org/techniques/T1083/) | Evidence G lists three discovered file paths. |

## Finding and remediation

**Critical · Remote command execution through the vulnerable SMB service.** I rated the finding Critical in this lab because the exercise produced a remote session with confirmed SYSTEM access. That rating describes the demonstrated lab configuration.

I would prioritize the relevant [MS17-010 security updates](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010), disable SMBv1 where it is unnecessary and limit SMB access to the systems that require it. After containing a compromised host, exposed account credentials also need rotation and a review for reuse.

To verify remediation, I would check update inventory, the approved SMB configuration and network access rules, then confirm that required shares still work for authorized clients. Remediation was outside my recorded lab activity.

## Evidence notes

This article combines my saved lab records with cited reference context. Every terminal block is retained from the supplied excerpts, including its original syntax, addresses, account values and timestamps. The sequence is organized by lab stage. Evidence H has no timestamp, so its precise position within the session is unknown.

My original Nmap command and output, module configuration and execution commands, shell-upgrade commands and full process list were not retained in the supplied excerpts. The first shell’s identity, a password-based login, Administrator and Guest hash records, flag contents and submissions, and the session’s termination are also unrecorded. SYSTEM is confirmed for session 2, while the first shell’s privileges remain unknown. The file-search output labels its dates UTC while displaying −0700 offsets, so those modification times are not used to date the exercise.

## References and credit

- [TryHackMe · Blue](https://tryhackme.com/room/blue) — the assigned training room.

- [Philopater Shenouda · Blue walkthrough](https://medium.com/@PhilopaterSh/tryhackme-blue-writeup-walkthrough-with-answers-765c273485e2) — community guide consulted during the exercise.

- [Hritik Arya · Blue walkthrough](https://medium.com/@hritikarya47/tryhackme-blue-walkthrough-7a0356c37669) — additional reference for explaining findings and the room’s directory hints.

- [Microsoft · MS17-010](https://learn.microsoft.com/en-us/security-updates/securitybulletins/2017/ms17-010) — SMBv1 vulnerability and update information.

- [Rapid7 · Manage Meterpreter and Shell Sessions](https://docs.rapid7.com/metasploit/manage-meterpreter-and-shell-sessions/) — session terminology and capabilities.

- [CrackStation](https://crackstation.net/) — the recovery service shown in my screenshot.

- MITRE ATT&CK — technique pages linked in the investigation table.

- Personal evidence — my saved lab notes, selected Metasploit transcript excerpts A–H and the supplied CrackStation screenshot.

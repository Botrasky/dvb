---
title: Blue
slug: tryhackme-blue
summary: A Windows Server lab on MS17-010, SYSTEM access, and what the session logs actually prove.
topic: general
difficulty: Easy
platform: TryHackMe
cover: /assets/writeup-covers/tryhackme-blue.svg
date: 2026-12-14
status: published
---

# Blue

## What I investigated

On 14 December 2026, I worked through the Blue room on TryHackMe. My scope was the assigned Windows Server 2012 R2 training machine. I wanted to understand the impact of an unpatched SMB service.

## What the session showed

My initial scan pointed to MS17-010 (EternalBlue). I did not save the original Nmap output, so I used the recorded Metasploit check as evidence for the finding.

## What SYSTEM meant

The transcript showed remote command execution and a later session running as NT AUTHORITY\SYSTEM. Changing the session type gave me different tools. I had no earlier identity check showing lower privileges, so I could not claim a separate privilege escalation.

## What I could verify

The session exposed local account data. A matching recovery result showed that one lab password could be recovered. I did not test a login with it. I also located three flag files, but the transcript did not show their contents or a submission.

## What I would change

I would apply the relevant Windows security updates, disable SMBv1 where it is unnecessary, and limit SMB access to trusted systems. In my next lab, I would save the original scan and record the session identity before and after each change.

## Sources and credit

I consulted Philopater Shenouda’s Blue walkthrough during the exercise. My findings draw on my saved session transcript and password recovery screenshot. Credentials and flag answers are omitted.

[TryHackMe Blue](https://tryhackme.com/room/blue)

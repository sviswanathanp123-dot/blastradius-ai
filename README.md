# BlastRadius AI

A Forge app for Jira and Confluence that warns you before a ticket breaks something. It reads a Jira ticket, searches Confluence for rules that apply (for example ADR-009 Payment Timeout Policy) and Jira for similar past incidents, then gives a risk score.

## What it does
- **Rovo agent: Risk Analyst.** Ask in Rovo chat: "What is the risk of BLAST-1?" The agent calls an action that returns the risk score, the rules that may be violated (with their text) and similar past incidents.
- **Issue panel.** A panel on the Jira ticket shows the risk score, matched rules and past incidents as a graph, with a button to flag the ticket for the Tech Lead.
- Runs on Atlassian Forge. No external services.

## Install
Install link (Jira and Confluence):

https://developer.atlassian.com/console/install/c6a6fb83-03bd-4b7a-a32b-0b1b8deef278?signature=AYABeIJwY8SDc8%2BJWQbHT3AR5ywAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBzyRZMDXjBWtrjavEJd8w%2FAAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDBBBaIpm9r4I0aTEBQIBEIA7R5I2OKCzS6Z4YGhsjwRPgBNvLSmHidW0DMfYQFNbwqQmtYtfgC6bjBOAGL4ctzC5NU9X2ax%2FmX5zhMoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH27JBoi863WBGDrL1467fWAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMxnMiFDcqY%2BAxEolfAgEQgDvlC%2BNCbhu%2BZF86X8D9H2LwTSC9CnLtReQ6nEle8RYEchND6Th6%2BgFcPLpAIaMu7I0nmEvIuBLVfff8tAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAel0eMV7tViWnULfMVwjsvkAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyeR65Dgn3g%2FA%2FbzO0CARCAO%2Bx8Zpfaw4NAMav7vCPRUPzubx%2B64b%2F3wF8qhzD4fVfSfJN3CDPLz%2BVDoH6ZWs%2FvcGhovhwT0gqfFLnAAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEqh9eBz4REhnbt86Ewgr%2Bb%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLAdWTFl9rX8iNeHp%2Fc4n1WRMqVN%2FDx6aH4eO4dETpWcTyqYqDF7obKwKZ%2FU2rOju%2FSGfsZ2yt4mJCuMzag%2FuKGzTE%3D&product=confluence&product=jira

Rovo chat needs a site with Rovo enabled (for example a Forge demo site: `forge site provision`).

## Sample data for testing
Create these on your site so the agent has something to find:
1. Jira ticket BLAST-1: "Reduce payment loading time from 30s to 5s". Description: "Payment API response is slow. Reduce checkout timeout."
2. Jira ticket BLAST-2: "Payment failures after checkout timeout reduced". Description: "Production incident: the payment API timeout was reduced from 30s to 10s to make loading faster. Many bank payments needed more than 10 seconds, which caused failed payments and customer complaints. The change was rolled back."
3. Confluence page (type Page, not Live doc) "ADR-009 Payment Timeout Policy": "Status: Accepted. The payment checkout timeout must stay at 30 seconds. Do not reduce the payment API timeout below 30 seconds. Reducing the timeout causes payment gateway failures and duplicate charges. Any change to this timeout requires Tech Lead approval."

## Try it
Open Rovo chat, pick Risk Analyst and ask: What is the risk of BLAST-1?
Expected: high risk, ADR-009 rule, and BLAST-2 as a similar past incident.

## Built with
Forge, Rovo agent and action modules, Jira and Confluence REST APIs, React (issue panel).

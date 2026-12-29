package com.suryasujit.nexblog;
import org.junit.Test;import static org.junit.Assert.*;
public class CompanionTest {
 @Test public void notes(){assertEquals(0,NoteRules.wordCount("  "));assertEquals(3,NoteRules.wordCount("one\n two  three"));}
 @Test public void links(){assertTrue(RouteRules.allowed("https://nexblog-eight.vercel.app/search"));assertFalse(RouteRules.allowed("http://nexblog-eight.vercel.app/search"));assertFalse(RouteRules.allowed("https://nexblog-eight.vercel.app.evil.invalid/"));assertFalse(RouteRules.allowed("https://evil.invalid@nexblog-eight.vercel.app/"));assertFalse(RouteRules.allowed("https://nexblog-eight.vercel.app:444/"));assertFalse(RouteRules.allowed("https://nexblog-eight.vercel.app/?token=abc"));assertFalse(RouteRules.allowed("javascript:alert(1)"));}
}

package main

import (
	"strings"
	"testing"
)

func TestCheckRange(t *testing.T) {
	for _, tc := range []struct {
		body          string
		want, wantErr bool
	}{
		{"OTHER:4\nMATCH:2\n", true, false},
		{"OTHER:3\r\nMATCH:0\r\n", false, false},
		{"MATCH:bad\n", false, true},
		{strings.Repeat("x", 70_000), false, true},
	} {
		got, err := checkRange(strings.NewReader(tc.body), "MATCH")
		if got != tc.want || (err != nil) != tc.wantErr {
			t.Errorf("checkRange = %v, %v; want %v, error %v", got, err, tc.want, tc.wantErr)
		}
	}
}

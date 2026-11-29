package main

import (
	"bufio"
	"context"
	"crypto/sha1"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
	"time"
)

func isPasswordCompromised(ctx context.Context, password string) (bool, error) {
	digest := sha1.Sum([]byte(password))
	hash := strings.ToUpper(hex.EncodeToString(digest[:]))
	prefix, suffix := hash[:5], hash[5:]

	httpClient := &http.Client{
		Timeout: 10 * time.Second,
	}

	req, err := http.NewRequestWithContext(ctx, "GET", "https://api.pwnedpasswords.com/range/"+prefix, nil)
	if err != nil {
		return false, err
	}
	req.Header.Add("Add-Padding", "true")

	response, err := httpClient.Do(req)
	if err != nil {
		return false, err
	}

	defer response.Body.Close()

	if response.StatusCode != http.StatusOK {
		return false, fmt.Errorf("unexpected http status code: %d", response.StatusCode)
	}

	return checkRange(response.Body, suffix)
}

func checkRange(body io.Reader, suffix string) (bool, error) {
	scanner := bufio.NewScanner(body)
	for scanner.Scan() {
		hash, count, found := strings.Cut(scanner.Text(), ":")
		if !found || strings.TrimSpace(hash) != suffix {
			continue
		}
		occurrences, err := strconv.ParseInt(strings.TrimSpace(count), 10, 64)
		if err != nil {
			return false, err
		}
		if occurrences > 0 {
			return true, nil
		}
	}
	return false, scanner.Err()
}

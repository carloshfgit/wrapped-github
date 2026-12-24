export const OVERVIEW_QUERY = /* GraphQL */ `
  query Overview($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      id
      login
      name
      avatarUrl(size: 256)
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            name
            nameWithOwner
            isPrivate
            owner {
              login
            }
            primaryLanguage {
              name
            }
          }
        }
        popularPullRequestContribution {
          pullRequest {
            title
            url
            comments {
              totalCount
            }
            repository {
              nameWithOwner
              isPrivate
            }
          }
        }
      }
    }
  }
`;

export const COMMIT_DATES_QUERY = /* GraphQL */ `
  query CommitDates(
    $owner: String!
    $name: String!
    $author: ID!
    $since: GitTimestamp!
    $until: GitTimestamp!
    $after: String
  ) {
    repository(owner: $owner, name: $name) {
      defaultBranchRef {
        target {
          __typename
          ... on Commit {
            history(first: 100, after: $after, author: { id: $author }, since: $since, until: $until) {
              nodes {
                authoredDate
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }
        }
      }
    }
  }
`;

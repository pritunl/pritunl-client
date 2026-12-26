package cmd

import (
	"github.com/pritunl/pritunl-client/cli/errortypes"
	"github.com/pritunl/pritunl-client/cli/sprofile"
	"github.com/spf13/cobra"
)

var StartCmd = &cobra.Command{
	Use:   "start [profile_id]",
	Short: "Start profile",
	Run: func(cmd *cobra.Command, args []string) {
		if len(args) == 0 {
			cobra.CheckErr("cmd: Missing profile ID")
		}

		err := sprofile.Start(args[0], mode, username, password,
			passwordPrompt)
		if authErr, ok := err.(errortypes.AuthenticationError); ok {
			cobra.CheckErr(authErr.GetMessage())
		}
		cobra.CheckErr(err)
	},
}
